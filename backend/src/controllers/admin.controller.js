const { adminUserDtoSchema, loginResultDtoSchema, messageResponseDtoSchema } = require('@servicedunia/contracts');
const authService = require('../services/auth.service');
const adminService = require('../services/admin.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { mapAdminUserDto, mapPaginatedDto } = require('../mappers/content.mapper');

/**
 * Admin Login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  return sendSuccess(res, loginResultDtoSchema.parse(result));
});

const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout(req.admin._id);
  return sendSuccess(res, messageResponseDtoSchema.parse(result));
});

/**
 * Admin Profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const admin = await authService.getProfile(req.admin.id);
  return sendSuccess(res, mapAdminUserDto(admin));
});

/**
 * User Management (Admin Accounts)
 */
const listAdmins = asyncHandler(async (req, res) => {
  const result = await adminService.listAdmins(req.query);
  return sendSuccess(res, mapPaginatedDto(result, adminUserDtoSchema, mapAdminUserDto));
});

const createAdmin = asyncHandler(async (req, res) => {
  const admin = await adminService.createAdmin(req.body, req.admin);
  return sendSuccess(res, mapAdminUserDto(admin), 201);
});

const updateAdmin = asyncHandler(async (req, res) => {
  const admin = await adminService.updateAdmin(req.params.id, req.body, req.admin);
  return sendSuccess(res, mapAdminUserDto(admin));
});

const deleteAdmin = asyncHandler(async (req, res) => {
  await adminService.deleteAdmin(req.params.id, req.admin);
  return sendSuccess(res, messageResponseDtoSchema.parse({ message: 'Admin deleted' }));
});

module.exports = {
  login,
  logout,
  getProfile,
  listAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
};
