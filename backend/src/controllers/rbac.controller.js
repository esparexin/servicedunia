const {
  ALL_PERMISSIONS,
  APP_ROLE_DEFINITIONS,
  ROLES,
  rolesMatrixResponseSchema,
} = require('@servicedunia/contracts');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.getRolesMatrix = asyncHandler(async (_req, res) => {
  const payload = rolesMatrixResponseSchema.parse({
    superAdminRole: ROLES.SUPER_ADMIN,
    roles: Object.values(APP_ROLE_DEFINITIONS).map((def) => ({
      role: def.role,
      app: def.app,
      label: def.label,
      description: def.description,
      permissions: [...def.permissions],
    })),
    allPermissions: [...ALL_PERMISSIONS],
  });
  return sendSuccess(res, payload);
});
