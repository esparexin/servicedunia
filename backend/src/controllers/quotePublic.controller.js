const asyncHandler = require('../utils/asyncHandler');
const { sendError, sendSuccess } = require('../utils/response');
const { getOrCreateGuestSession } = require('../middlewares/guestSession.middleware');
const catalogueService = require('../services/quote/quoteCataloguePublic.service');
const guestService = require('../services/quote/quoteGuest.service');
const { renderQuotationPdf } = require('../services/quote/quotePdf.service');

exports.listProducts = asyncHandler(async (req, res) => {
  const data = await catalogueService.listPublicQuoteProducts(req.validatedQuery || {});
  return sendSuccess(res, data);
});

exports.getProductBySlug = asyncHandler(async (req, res) => {
  const item = await catalogueService.getPublicQuoteProductBySlug(req.params.slug);
  if (!item) return sendError(res, 'Quote product not found', 404, req.originalUrl);
  return sendSuccess(res, item);
});

exports.listRecommendations = asyncHandler(async (req, res) => {
  const items = await catalogueService.listPublicQuoteRecommendations(req.params.productIdOrSlug);
  return sendSuccess(res, items);
});

exports.listCategories = asyncHandler(async (_req, res) => {
  const data = await catalogueService.listPublicQuoteCategories();
  return sendSuccess(res, data);
});

exports.getCategoryBySlug = asyncHandler(async (req, res) => {
  const data = await catalogueService.getPublicQuoteCategoryBySlug(req.params.slug);
  if (!data) return sendError(res, 'Quote category not found', 404, req.originalUrl);
  return sendSuccess(res, data);
});

exports.listBrands = asyncHandler(async (_req, res) => {
  const data = await catalogueService.listPublicQuoteBrands();
  return sendSuccess(res, data);
});

exports.getFacets = asyncHandler(async (req, res) => {
  const data = await catalogueService.getPublicQuoteFacets(req.validatedQuery || {});
  return sendSuccess(res, data);
});

exports.createEnquiry = asyncHandler(async (req, res) => {
  const session = await getOrCreateGuestSession(req, res, {
    customerName: req.body.customerName,
    customerEmail: req.body.customerEmail,
    customerPhone: req.body.customerPhone,
    customerAddress: req.body.customerAddress,
  });
  const result = await guestService.submitGuestEnquiry(req.body, session);
  return sendSuccess(res, result.quotation, result.isReplay ? 200 : 201);
});

exports.listGuestQuotations = asyncHandler(async (req, res) => {
  const data = await guestService.listGuestQuotations(req.guestSession);
  return sendSuccess(res, data);
});

exports.updateGuestProfile = asyncHandler(async (req, res) => {
  const session = req.guestSession || (await getOrCreateGuestSession(req, res, req.body));
  const profile = await guestService.updateGuestProfile(session, req.body);
  return sendSuccess(res, profile);
});

exports.updateGuestQuotationEmail = asyncHandler(async (req, res) => {
  const updated = await guestService.updateGuestQuotationEmail(
    req.guestSession,
    req.params.id,
    req.body.customerEmail,
  );
  if (!updated) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  return sendSuccess(res, updated);
});

exports.downloadGuestQuotationPdf = asyncHandler(async (req, res) => {
  const detail = await guestService.findGuestQuotationById(req.guestSession, req.params.id);
  if (!detail) return sendError(res, 'Quotation not found', 404, req.originalUrl);
  if (!detail.issuedDocument) {
    return sendError(res, 'Quotation PDF is available once issued', 409, req.originalUrl);
  }
  const pdf = renderQuotationPdf(detail.issuedDocument);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${detail.referenceNumber}.pdf"`);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(pdf);
});
