const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/admin.model');

/**
 * Generate JWT Token (1 hour expiry)
 */
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '1h'
    });
};

/**
 * Authenticate Admin
 */
const login = async (email, password) => {
    const admin = await Admin.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!admin) {
        throw Object.assign(new Error('Invalid credentials'), { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
        throw Object.assign(new Error('Invalid credentials'), { status: 401 });
    }

    const token = generateToken(admin._id);

    return {
        data: {
            id: admin._id,
            email: admin.email,
            role: admin.role
        },
        token
    };
};

/**
 * Get Admin Profile
 */
const getProfile = async (id) => {
    const admin = await Admin.findById(id);
    if (!admin) {
        throw Object.assign(new Error('Admin not found'), { status: 404 });
    }
    return admin;
};

module.exports = {
    login,
    getProfile
};
