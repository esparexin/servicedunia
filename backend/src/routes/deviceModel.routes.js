const express = require('express');
const router = express.Router();

const deviceModelController = require('../controllers/deviceModel.controller');
const publicationController = require('../controllers/publication.controller');
const { authorize, requirePermission } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { PERMISSIONS, ROLES } = require('../constants');
const { bulkPublicationStatusSchema, updatePublicationStatusSchema } = require('../validations/content.validation');
const { createDeviceModelSchema, updateDeviceModelSchema } = require('../validations/deskConfig.validation');

router.get('/', requirePermission(PERMISSIONS.DESK_MODELS_READ), deviceModelController.getAdminModels);
router.patch('/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateModels);
router.post('/', requirePermission(PERMISSIONS.DESK_MODELS_WRITE), validate(createDeviceModelSchema), deviceModelController.createModel);
router.put('/:id', requirePermission(PERMISSIONS.DESK_MODELS_WRITE), validate(updateDeviceModelSchema), deviceModelController.updateModel);
router.patch('/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), deviceModelController.updateModelStatus);
router.delete('/:id', requirePermission(PERMISSIONS.DESK_MODELS_WRITE), deviceModelController.deleteModel);

module.exports = router;
