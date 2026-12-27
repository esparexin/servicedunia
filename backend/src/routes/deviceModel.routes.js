const express = require('express');
const router = express.Router();

const deviceModelController = require('../controllers/deviceModel.controller');
const publicationController = require('../controllers/publication.controller');
const { authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { ROLES } = require('../constants');
const { bulkPublicationStatusSchema, updatePublicationStatusSchema } = require('../validations/content.validation');
const { createDeviceModelSchema, updateDeviceModelSchema } = require('../validations/deskConfig.validation');

router.get('/', deviceModelController.getAdminModels);
router.patch('/bulk-status', authorize(ROLES.SUPER_ADMIN), validate(bulkPublicationStatusSchema), publicationController.bulkUpdateModels);
router.post('/', validate(createDeviceModelSchema), deviceModelController.createModel);
router.put('/:id', validate(updateDeviceModelSchema), deviceModelController.updateModel);
router.patch('/:id/status', authorize(ROLES.SUPER_ADMIN), validate(updatePublicationStatusSchema), deviceModelController.updateModelStatus);
router.delete('/:id', deviceModelController.deleteModel);

module.exports = router;
