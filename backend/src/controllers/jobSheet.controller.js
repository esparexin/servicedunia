const jobSheetService = require('../services/jobSheet.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

exports.listJobSheets = asyncHandler(async (req, res) => {
  const jobSheets = await jobSheetService.listJobSheets(req.query);
  return sendSuccess(res, jobSheets);
});

exports.getJobSheet = asyncHandler(async (req, res) => {
  const jobSheet = await jobSheetService.getAdminJobSheetById(req.params.id);
  return sendSuccess(res, jobSheet);
});

exports.createJobSheet = asyncHandler(async (req, res) => {
  const result = await jobSheetService.createJobSheet(req.body, req.admin?._id);
  return sendSuccess(
    res,
    {
      ...result.jobSheet.toObject(),
      customerAccessUrl: result.customerAccessUrl,
    },
    201,
  );
});

exports.reissueAccessLink = asyncHandler(async (req, res) => {
  const result = await jobSheetService.reissueAccessLink(req.params.id);
  return sendSuccess(res, {
    ...result.jobSheet.toObject(),
    customerAccessUrl: result.customerAccessUrl,
  });
});
