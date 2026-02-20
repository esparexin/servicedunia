const Admin = require('../models/admin.model');
const bcrypt = require('bcryptjs');

/**
 * List all admins (restricted to SUPER_ADMIN)
 */
const listAdmins = async () => {
    return await Admin.find({}).sort({ createdAt: -1 });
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
