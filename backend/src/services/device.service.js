const Device = require('../models/device.model');
const Customer = require('../models/customer.model');
const { DEVICE_TYPES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');

async function listDevices(customerId) {
  const filter = {};
  if (customerId) {
    filter.customer = customerId;
  }
  return await Device.find(filter).populate('customer', 'name phone email').sort({ createdAt: -1 });
}

async function listDevicesPaginated(query = {}) {
  const filter = {};
  if (typeof query.customerId === 'string' && /^[0-9a-fA-F]{24}$/.test(query.customerId)) {
    filter.customer = query.customerId;
  }
  if (typeof query.deviceType === 'string' && Object.values(DEVICE_TYPES).includes(query.deviceType)) {
    filter.deviceType = query.deviceType;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const rx = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ brand: rx }, { model: rx }, { serialOrImei: rx }];
  }
  return await paginateModel(Device, {
    filter,
    query,
    populate: { path: 'customer', select: 'name phone email' },
    allowedSortFields: ['createdAt', 'brand', 'deviceType'],
  });
}

async function createDevice(data) {
  const customer = await Customer.findById(data.customerId);
  if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });

  const serial = String(data.serialOrImei || '').trim();
  if (serial) {
    const existing = await Device.findOne({ customer: customer._id, serialOrImei: serial });
    if (existing) {
      const err = new Error('A device with this serial/IMEI is already registered for this customer');
      err.status = 409;
      err.existingDevice = existing;
      throw err;
    }
  }

  return await Device.create({
    customer: customer._id,
    deviceType: data.deviceType,
    brand: data.brand,
    model: data.model || '',
    serialOrImei: serial,
    notes: data.notes || '',
  });
}

module.exports = {
  listDevices,
  listDevicesPaginated,
  createDevice,
};
