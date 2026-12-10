const Device = require('../models/device.model');
const Customer = require('../models/customer.model');

async function listDevices(customerId) {
  const filter = {};
  if (customerId) {
    filter.customer = customerId;
  }
  return await Device.find(filter).populate('customer', 'name phone email').sort({ createdAt: -1 });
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
  createDevice,
};
