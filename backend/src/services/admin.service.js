const Admin = require('../models/admin.model');
const { ROLES } = require('../constants');
const { escapeRegex, paginateModel } = require('../utils/pagination');

/**
 * List all admins paginated (restricted to SUPER_ADMIN)
 */
const listAdmins = async (query = {}) => {
  const filter = {};
  if (typeof query.role === 'string' && Object.values(ROLES).includes(query.role)) {
    filter.role = query.role;
  }
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (typeof query.q === 'string' && query.q.trim()) {
    filter.email = new RegExp(escapeRegex(query.q.trim()), 'i');
  }
  return await paginateModel(Admin, {
    filter,
    query,
    allowedSortFields: ['createdAt', 'email', 'role'],
  });
};

/**
 * Create Admin (restricted to SUPER_ADMIN)
 */
const createAdmin = async (data) => {
    const existing = await Admin.findOne({ email: data.email });
    if (existing) {
        throw Object.assign(new Error('Admin with this email already exists'), { status: 400 });
    }
    return await Admin.create(data);
};

/**
 * Update Admin
 */
const updateAdmin = async (id, data) => {
    const admin = await Admin.findById(id);
    if (!admin) {
        throw Object.assign(new Error('Admin not found'), { status: 404 });
    }

    // Update fields
    if (data.email) admin.email = data.email;
    if (data.password) admin.password = data.password;
    if (data.role) admin.role = data.role;
    if (data.isActive !== undefined) admin.isActive = data.isActive;

    return await admin.save();
};

/**
 * Delete Admin
 */
const deleteAdmin = async (id) => {
    const admin = await Admin.findByIdAndDelete(id);
    if (!admin) {
        throw Object.assign(new Error('Admin not found'), { status: 404 });
    }
    return admin;
};

module.exports = {
    listAdmins,
    createAdmin,
    updateAdmin,
    deleteAdmin
};
