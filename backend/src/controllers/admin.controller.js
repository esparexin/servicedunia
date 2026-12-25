const authService = require('../services/auth.service');
const adminService = require('../services/admin.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/**
 * Admin Login
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return sendSuccess(res, result);
});

const logout = asyncHandler(async (req, res) => {
    const result = await authService.logout(req.admin._id);
    return sendSuccess(res, result);
});

/**
 * Admin Profile
 */
const getProfile = asyncHandler(async (req, res) => {
    const admin = await authService.getProfile(req.admin.id);
    return sendSuccess(res, admin);
});

/**
 * User Management (Admin Accounts)
 */
const listAdmins = asyncHandler(async (req, res) => {
    const result = await adminService.listAdmins(req.query);
    return sendSuccess(res, result);
});

const createAdmin = asyncHandler(async (req, res) => {
    const admin = await adminService.createAdmin(req.body, req.admin?._id);
    return sendSuccess(res, admin, 201);
});

const updateAdmin = asyncHandler(async (req, res) => {
    const admin = await adminService.updateAdmin(req.params.id, req.body, req.admin?._id);
    return sendSuccess(res, admin);
});

const deleteAdmin = asyncHandler(async (req, res) => {
    await adminService.deleteAdmin(req.params.id, req.admin?._id);
    return sendSuccess(res, { message: 'Admin deleted' });
});

module.exports = {
    login,
    logout,
    getProfile,
    listAdmins,
    createAdmin,
    updateAdmin,
    deleteAdmin
};
