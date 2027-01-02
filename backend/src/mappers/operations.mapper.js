const {
  PERMISSIONS,
  adminJobSheetDtoSchema,
  customerDtoSchema,
  deskBootstrapDtoSchema,
  deviceBrandDtoSchema,
  deviceDtoSchema,
  hasAnyPermission,
  hasPermission,
  historicalBookingDtoSchema,
  historicalBookingsListDtoSchema,
  paginatedListSchema,
} = require('@servicedunia/contracts');
const { toPlain } = require('./content.mapper');
const {
  buildJobSheetBaseFields,
  mapApprovalSnapshotDto,
  mapEstimateDto,
  optIso,
  toIso,
  toPlainDoc,
  toPublicPaymentDto,
} = require('../services/jobSheetDto');

function mapCustomerDto(doc) {
  const plain = toPlain(doc) || {};
  delete plain.contactAudit;
  delete plain.isDeleted;
  delete plain.normalizedPhone;
  return customerDtoSchema.parse({
    _id: String(plain._id),
    name: plain.name,
    phone: plain.phone,
    email: plain.email,
    contactRevision: plain.contactRevision ?? 1,
    ...(plain.emailConfirmedAt ? { emailConfirmedAt: plain.emailConfirmedAt } : {}),
    createdAt: plain.createdAt || new Date().toISOString(),
  });
}

function mapDeviceDto(doc) {
  const plain = toPlain(doc) || {};
  delete plain.isDeleted;
  const customer =
    plain.customer && typeof plain.customer === 'object'
      ? {
          _id: String(plain.customer._id),
          name: plain.customer.name,
          phone: plain.customer.phone,
          email: plain.customer.email,
        }
      : String(plain.customer);
  return deviceDtoSchema.parse({
    _id: String(plain._id),
    customer,
    deviceType: plain.deviceType,
    brand: plain.brand,
    ...(plain.model ? { model: plain.model } : {}),
    ...(plain.serialOrImei ? { serialOrImei: plain.serialOrImei } : {}),
    ...(plain.notes ? { notes: plain.notes } : {}),
    createdAt: plain.createdAt || new Date().toISOString(),
  });
}

function mapNotificationLogDto(log) {
  const obj = toPlainDoc(log);
  return {
    _id: String(obj._id),
    templateKey: obj.templateKey,
    channel: obj.channel,
    recipientMasked: obj.recipientMasked,
    status: obj.status,
    ...(obj.providerMessageId ? { providerMessageId: obj.providerMessageId } : {}),
    ...(obj.errorSummary ? { errorSummary: obj.errorSummary } : {}),
    sentAt: toIso(obj.sentAt),
  };
}

function mapExpenseDto(exp) {
  const obj = toPlainDoc(exp);
  return {
    _id: String(obj._id),
    partDescription: obj.partDescription,
    quantity: obj.quantity,
    actualPurchaseCost: obj.actualPurchaseCost,
    ...(optIso(obj.purchasedAt) ? { purchasedAt: optIso(obj.purchasedAt) } : {}),
    ...(obj.purchaseReference ? { purchaseReference: obj.purchaseReference } : {}),
    ...(obj.notes ? { notes: obj.notes } : {}),
  };
}

function mapAdminJobSheetDto(doc, extras = {}, actor = null) {
  const obj = toPlainDoc(doc) || {};
  const canNotes = !actor || hasPermission(actor, PERMISSIONS.DESK_JOBSHEETS_NOTES_READ);
  const canExpenses = !actor || hasPermission(actor, PERMISSIONS.DESK_EXPENSES_READ);
  const canBilling =
    !actor || hasAnyPermission(actor, [PERMISSIONS.DESK_BILLING_READ, PERMISSIONS.DESK_DELIVERY_MANAGE]);

  const parent =
    obj.parentJobSheet && typeof obj.parentJobSheet === 'object' && obj.parentJobSheet.jobNumber
      ? { _id: String(obj.parentJobSheet._id), jobNumber: obj.parentJobSheet.jobNumber }
      : obj.parentJobSheet
        ? String(obj.parentJobSheet)
        : undefined;

  return adminJobSheetDtoSchema.parse({
    ...buildJobSheetBaseFields(obj, { includeFinancials: canBilling }),
    _id: String(obj._id),
    customer: mapCustomerDto(obj.customer),
    device: mapDeviceDto(obj.device),
    ...(canNotes && obj.staffNotes ? { staffNotes: obj.staffNotes } : {}),
    ...(canNotes && obj.internalNotes ? { internalNotes: obj.internalNotes } : {}),
    currentEstimateVersion: obj.currentEstimateVersion ?? 0,
    estimates: (obj.estimates || []).map(mapEstimateDto),
    ...(Array.isArray(extras.approvalHistory)
      ? { approvalHistory: extras.approvalHistory.map(mapApprovalSnapshotDto) }
      : {}),
    ...(Array.isArray(extras.notifications)
      ? { notifications: extras.notifications.map(mapNotificationLogDto) }
      : {}),
    ...(canExpenses && Array.isArray(obj.expenses) ? { expenses: obj.expenses.map(mapExpenseDto) } : {}),
    ...(canBilling && Array.isArray(extras.payments) ? { payments: extras.payments.map(toPublicPaymentDto) } : {}),
    ...(canBilling && extras.latestTransaction
      ? { latestTransaction: toPublicPaymentDto(extras.latestTransaction) }
      : {}),
    ...(parent ? { parentJobSheet: parent } : {}),
    ...(extras.customerAccessUrl ? { customerAccessUrl: extras.customerAccessUrl } : {}),
    ...(optIso(obj.access?.issuedAt) ? { accessIssuedAt: optIso(obj.access.issuedAt) } : {}),
    ...(optIso(obj.access?.expiresAt) ? { accessExpiresAt: optIso(obj.access.expiresAt) } : {}),
    createdAt: toIso(obj.createdAt),
    updatedAt: toIso(obj.updatedAt),
  });
}

function mapDeviceBrandDto(doc) {
  const plain = toPlain(doc) || {};
  delete plain.slugLocked;
  delete plain.createdAt;
  delete plain.updatedAt;
  return deviceBrandDtoSchema.parse({
    ...plain,
    _id: String(plain._id),
    deskEnabled: plain.deskEnabled !== false,
    publicStatus: plain.publicStatus || 'DRAFT',
    sortOrder: plain.sortOrder ?? 0,
  });
}

function mapDeskBootstrapDto(data) {
  const plain = toPlain(data) || {};
  return deskBootstrapDtoSchema.parse({
    ...plain,
    brands: (plain.brands || []).map(mapDeviceBrandDto),
  });
}

function mapBookingDto(doc) {
  const plain = toPlain(doc) || {};
  delete plain.isDeleted;
  delete plain.deletedAt;
  const service =
    plain.service && typeof plain.service === 'object'
      ? { _id: String(plain.service._id), title: plain.service.title, slug: plain.service.slug }
      : plain.service
        ? String(plain.service)
        : null;
  return historicalBookingDtoSchema.parse({
    _id: String(plain._id),
    customerName: plain.customerName,
    phone: plain.phone,
    service,
    ...(plain.message ? { message: plain.message } : {}),
    status: plain.status,
    ...(plain.source ? { source: plain.source } : {}),
    createdAt: plain.createdAt || new Date().toISOString(),
  });
}

function mapBookingsListDto(result) {
  return historicalBookingsListDtoSchema.parse({
    bookings: (result?.bookings || []).map(mapBookingDto),
    pagination: result?.pagination,
  });
}

function mapOpsPaginatedDto(result, schema, mapper) {
  return paginatedListSchema(schema).parse({
    items: (result?.items || []).map(mapper),
    pagination: result?.pagination,
  });
}

module.exports = {
  mapCustomerDto,
  mapDeviceDto,
  mapAdminJobSheetDto,
  mapDeviceBrandDto,
  mapDeskBootstrapDto,
  mapBookingDto,
  mapBookingsListDto,
  mapOpsPaginatedDto,
};
