const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/admin.model');
const { getJwtConfig } = require('../config/security');

/**
 * Generate JWT Token using centralized security config
 */
const generateToken = (id) => {
  const { secret, expiresIn } = getJwtConfig();
  return jwt.sign({ id }, secret, { expiresIn });
};

/**
 * Authenticate Admin (rejects invalid credentials and inactive accounts)
 */
const login = async (email, password) => {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail }).select('+password');

  if (!admin) {
    throw Object.assign(new Error('Invalid credentials'), { status: 401 });
  }

  if (admin.isActive === false) {
    throw Object.assign(new Error('Admin account is inactive'), { status: 403 });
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
      role: admin.role,
    },
    token,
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
  if (admin.isActive === false) {
    throw Object.assign(new Error('Admin account is inactive'), { status: 403 });
  }
  return admin;
};

module.exports = {
  login,
  getProfile,
};
