const Customer = require('../models/customer.model');
const JobSheet = require('../models/jobSheet.model');
const RepairApprovalRequest = require('../models/repairApprovalRequest.model');
const { APPROVAL_STATUS } = require('../constants');
const { normalizePhoneDigits } = require('../utils/tokens');
const { escapeRegex, paginateModel } = require('../utils/pagination');

async function searchCustomers(queryText = '') {
  const q = String(queryText || '').trim();
  if (!q) {
    return await Customer.find().sort({ createdAt: -1 }).limit(50);
  }
  const rx = new RegExp(escapeRegex(q), 'i');
  const digits = normalizePhoneDigits(q);
  const orConditions = [{ name: rx }, { email: rx }, { phone: rx }];
  if (digits.length >= 3) {
    orConditions.push({ normalizedPhone: new RegExp(escapeRegex(digits)) });
  }
  return await Customer.find({ $or: orConditions }).sort({ createdAt: -1 }).limit(50);
}

async function listCustomersPaginated(query = {}) {
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const digits = normalizePhoneDigits(q);
    const orConditions = [{ name: rx }, { email: rx }, { phone: rx }];
    if (digits.length >= 3) orConditions.push({ normalizedPhone: new RegExp(escapeRegex(digits)) });
    filter.$or = orConditions;
  }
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
  const normalizedPhone = normalizePhoneDigits(data.phone);

  const existing = await Customer.findOne({
    $or: [{ email }, { normalizedPhone }],
  });

  if (existing) {
    const err = new Error('Customer with this email or mobile number already exists. Reuse the existing record.');
    err.status = 409;
    err.existingCustomer = existing;
    throw err;
  }

  return await Customer.create({
    name: data.name,
    phone: data.phone,
    normalizedPhone,
    email,
    emailConfirmedAt: new Date(),
    contactRevision: 1,
  });
}

async function updateCustomer(id, data, adminId) {
  const customer = await Customer.findById(id).select('+contactAudit');
  if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });

  const nextEmail = data.email ? String(data.email).trim().toLowerCase() : customer.email;
  const nextPhone = data.phone ? String(data.phone).trim() : customer.phone;
  const nextNormalizedPhone = normalizePhoneDigits(nextPhone);

  if (nextEmail !== customer.email || nextNormalizedPhone !== customer.normalizedPhone) {
    const conflict = await Customer.findOne({
      _id: { $ne: id },
      $or: [{ email: nextEmail }, { normalizedPhone: nextNormalizedPhone }],
    });
    if (conflict) {
      throw Object.assign(new Error('Another customer already uses this email or mobile number'), { status: 409 });
    }
  }

  const emailChanged = nextEmail !== customer.email;
  const phoneChanged = nextNormalizedPhone !== customer.normalizedPhone;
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

  await customer.save();

  if (contactChanged) {
    const now = new Date();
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
      ),
    ]);
  }

  return customer;
}

module.exports = {
  searchCustomers,
  listCustomersPaginated,
  getCustomerById,
  createCustomer,
  updateCustomer,
};
