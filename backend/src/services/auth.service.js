const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/admin.model');
const { getJwtConfig } = require('../config/security');

/**
 * Generate JWT Token using centralized security config & tokenVersion claim
 */
const generateToken = (admin) => {
  const { secret, expiresIn } = getJwtConfig();
  const tv = Number.isInteger(admin?.tokenVersion) ? admin.tokenVersion : 0;
  return jwt.sign({ id: admin?._id || admin, tv }, secret, { expiresIn });
};

/**
 * Authenticate Admin (rejects invalid credentials and inactive accounts)
 */
const login = async (email, password) => {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail }).select('+password');

  if (!admin) {
    console.warn(`[Auth] event=login outcome=denied reason=invalid_credentials email=${normalizedEmail}`);
    throw Object.assign(new Error('Invalid credentials'), { status: 401 });
  }

  if (admin.isActive === false) {
    console.warn(`[Auth] event=login outcome=denied reason=inactive adminId=${admin._id}`);
    throw Object.assign(new Error('Admin account is inactive'), { status: 403 });
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    console.warn(`[Auth] event=login outcome=denied reason=invalid_credentials adminId=${admin._id}`);
    throw Object.assign(new Error('Invalid credentials'), { status: 401 });
  }

  const token = generateToken(admin);
  console.info(`[Auth] event=login outcome=success adminId=${admin._id} role=${admin.role}`);

  return {
    data: {
      id: String(admin._id),
      email: admin.email,
      role: admin.role,
    },
    token,
  };
};

/**
 * Revoke all active JWT sessions for this account by incrementing tokenVersion.
 */
const logout = async (adminId) => {
  await Admin.findByIdAndUpdate(adminId, { $inc: { tokenVersion: 1 } });
  console.info(`[Auth] event=logout outcome=success adminId=${adminId}`);
  return { message: 'Logged out successfully' };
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
  logout,
  getProfile,
};
