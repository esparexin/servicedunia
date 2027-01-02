const { getIndianMobileLookupVariants, normalizeIndianMobile } = require('@servicedunia/contracts');
const Customer = require('../models/customer.model');
const JobSheet = require('../models/jobSheet.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { runInTransaction } = require('../config/db');
const { APPROVAL_STATUS } = require('../constants');
const { normalizePhoneDigits } = require('../utils/tokens');
const { escapeRegex, paginateModel } = require('../utils/pagination');

function buildCustomerSearchFilter(queryText = '') {
  const q = String(queryText || '').trim();
  if (!q) return {};
  const rx = new RegExp(escapeRegex(q), 'i');
  const orConditions = [{ name: rx }, { email: rx }, { phone: rx }];
  for (const variant of getIndianMobileLookupVariants(q)) {
    if (variant.length >= 3) {
      orConditions.push({ normalizedPhone: new RegExp(escapeRegex(variant)) });
    }
  }
  return { $or: orConditions };
}

function buildPhoneMatchCondition(phoneInput) {
  const variants = getIndianMobileLookupVariants(phoneInput);
  if (variants.length > 0) {
    return { normalizedPhone: { $in: variants } };
  }
  return { normalizedPhone: normalizePhoneDigits(phoneInput) };
}

async function searchCustomers(queryText = '') {
  return await Customer.find(buildCustomerSearchFilter(queryText)).sort({ createdAt: -1 }).limit(50);
}

async function listCustomersPaginated(query = {}) {
  const filter = buildCustomerSearchFilter(typeof query.q === 'string' ? query.q : '');
  return await paginateModel(Customer, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'name', 'email'],
  });
}

async function getCustomerById(id) {
  const customer = await Customer.findById(id);
  if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });
  return customer;
}

async function createCustomer(data) {
  const email = String(data.email || '').trim().toLowerCase();
  const canonicalPhone = normalizeIndianMobile(data.phone) || String(data.phone || '').trim();
  const normalizedPhone = normalizePhoneDigits(canonicalPhone);

  const existing = await Customer.findOne({
    $or: [{ email }, buildPhoneMatchCondition(canonicalPhone)],
  });

  if (existing) {
    const err = new Error('Customer with this email or mobile number already exists. Reuse the existing record.');
    err.status = 409;
    err.existingCustomer = existing;
    throw err;
  }

  return await Customer.create({
    name: String(data.name || '').trim(),
    phone: canonicalPhone,
    normalizedPhone,
    email,
    emailConfirmedAt: new Date(),
    contactRevision: 1,
  });
}

async function updateCustomer(id, data, adminId) {
  return await runInTransaction(async (session) => {
    const baseQuery = Customer.findById(id);
    const scoped = session && typeof baseQuery?.session === 'function' ? baseQuery.session(session) : baseQuery;
    const customer = await scoped.select('+contactAudit');
    if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });

    const nextEmail = data.email ? String(data.email).trim().toLowerCase() : customer.email;
    const nextPhone = data.phone ? (normalizeIndianMobile(data.phone) || String(data.phone).trim()) : customer.phone;
    const nextNormalizedPhone = normalizePhoneDigits(nextPhone);
    const currentCanonicalPhone = normalizeIndianMobile(customer.normalizedPhone || customer.phone) || customer.normalizedPhone;

    const emailChanged = nextEmail !== customer.email;
    const phoneChanged = nextNormalizedPhone !== currentCanonicalPhone;

    if (emailChanged || phoneChanged) {
      const conflictQuery = Customer.findOne({
        _id: { $ne: id },
        $or: [{ email: nextEmail }, buildPhoneMatchCondition(nextPhone)],
      });
      const conflict = await (session && typeof conflictQuery?.session === 'function'
        ? conflictQuery.session(session)
        : conflictQuery);
      if (conflict) {
        throw Object.assign(new Error('Another customer already uses this email or mobile number'), { status: 409 });
      }
    }

    if (emailChanged && data.emailConfirmedWithCustomer !== true) {
      throw Object.assign(new Error('Confirm the updated email address with the customer before saving'), { status: 400 });
    }

    const auditEntries = [];
    if (emailChanged) {
      auditEntries.push({ field: 'email', previousValue: customer.email, nextValue: nextEmail, reason: data.reason || 'Staff update', changedBy: adminId });
      customer.email = nextEmail;
      customer.emailConfirmedAt = new Date();
    }
    if (phoneChanged) {
      auditEntries.push({ field: 'phone', previousValue: customer.phone, nextValue: nextPhone, reason: data.reason || 'Staff update', changedBy: adminId });
      customer.phone = nextPhone;
      customer.normalizedPhone = nextNormalizedPhone;
    }
    if (data.name && data.name !== customer.name) {
      customer.name = data.name;
    }

    const contactChanged = emailChanged || phoneChanged;
    if (contactChanged) {
      customer.contactRevision = (customer.contactRevision || 1) + 1;
      customer.contactAudit.push(...auditEntries);
    }

    await customer.save(session ? { session } : undefined);

    if (contactChanged) {
      const now = new Date();
      const txOpts = session ? { session } : undefined;
      await Promise.all([
        JobSheet.updateMany(
          { customer: customer._id },
          {
            $set: {
              contactRevisionSnapshot: customer.contactRevision,
              'access.revokedAt': now,
              'latestApproval.status': APPROVAL_STATUS.SUPERSEDED,
            },
            $inc: { 'access.tokenVersion': 1 },
          },
          txOpts,
        ),
        RepairApprovalRequest.updateMany(
          { customer: customer._id, actionable: true, status: APPROVAL_STATUS.PENDING },
          {
            $set: {
              status: APPROVAL_STATUS.SUPERSEDED,
              actionable: false,
              supersededReason: 'Customer contact details updated',
            },
            $unset: { approveTokenHash: '', rejectTokenHash: '' },
          },
          txOpts,
        ),
      ]);
    }

    return customer;
  });
}

module.exports = {
  searchCustomers,
  listCustomersPaginated,
  getCustomerById,
  createCustomer,
  updateCustomer,
};
