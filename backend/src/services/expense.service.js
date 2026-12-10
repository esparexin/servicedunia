const JobSheet = require('../models/jobSheet.model');
const { JOB_SHEET_STATUS } = require('../constants');
const { round2 } = require('./ledger.service');
const { getAdminJobSheetById } = require('./jobSheet.service');

async function addExpense(jobSheetId, input, adminId) {
  const jobSheet = await JobSheet.findById(jobSheetId).select('+expenses');
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
    throw Object.assign(new Error('Cannot modify expenses on a closed Job Sheet'), { status: 409 });
  }

  jobSheet.expenses.push({
    partDescription: input.partDescription,
    quantity: input.quantity,
    actualPurchaseCost: round2(input.actualPurchaseCost),
    purchasedAt: input.purchasedAt ? new Date(input.purchasedAt) : new Date(),
    purchaseReference: input.purchaseReference || '',
    notes: input.notes || '',
    createdBy: adminId,
  });
  await jobSheet.save();
  return await getAdminJobSheetById(jobSheet._id);
}

async function removeExpense(jobSheetId, expenseId) {
  const jobSheet = await JobSheet.findById(jobSheetId).select('+expenses');
  if (!jobSheet) throw Object.assign(new Error('Job Sheet not found'), { status: 404 });
  if (jobSheet.closedAt || jobSheet.lifecycleStatus === JOB_SHEET_STATUS.CLOSED) {
    throw Object.assign(new Error('Cannot modify expenses on a closed Job Sheet'), { status: 409 });
  }
  const before = jobSheet.expenses.length;
  jobSheet.expenses = jobSheet.expenses.filter((item) => String(item._id) !== String(expenseId));
  if (jobSheet.expenses.length === before) {
    throw Object.assign(new Error('Expense record not found'), { status: 404 });
  }
  await jobSheet.save();
  return await getAdminJobSheetById(jobSheet._id);
}

module.exports = {
  addExpense,
  removeExpense,
};
