import mongoose from 'mongoose';
import { Expense } from '../models/expense.model.js';
import { Sale } from '../models/sale.model.js';
import { AppError } from '../utils/AppError.js';
import { appCache } from '../utils/memoryCache.js';

const categories = ['software', 'vps', 'ip'];

function getAllowedFields(type, category) {
  const commonFields = type === 'sale'
    ? [
      'category',
      'customerName',
      'customerPhone',
      'date',
      'actualAmount',
      'costAmount',
      'paidAmount',
      'totalAmount',
    ]
    : ['category', 'date', 'totalAmount', 'paidAmount'];
  const categoryFields = category === 'software'
    ? ['name', 'dues']
    : ['series', 'status'];

  return [...commonFields, ...categoryFields];
}

function assertPayload(type, payload) {
  if (
    typeof payload !== 'object'
    || payload === null
    || Array.isArray(payload)
  ) {
    throw new AppError(400, 'Record data must be an object.');
  }

  if (!categories.includes(payload.category)) {
    throw new AppError(400, 'Record category is invalid.');
  }

  const allowedFields = getAllowedFields(type, payload.category);
  if (Object.keys(payload).some((field) => !allowedFields.includes(field))) {
    throw new AppError(400, 'Record data contains an unsupported field.');
  }

  const requiredFields = type === 'sale'
    ? ['category', 'customerName', 'customerPhone', 'date', 'paidAmount']
    : ['category', 'date', 'totalAmount', 'paidAmount'];
  requiredFields.push(payload.category === 'software' ? 'name' : 'series');
  for (const field of requiredFields) {
    if (!Object.hasOwn(payload, field)) {
      throw new AppError(400, `Record ${field} is required.`);
    }
  }

  if (type === 'sale') {
    const hasActualAmount = Object.hasOwn(payload, 'actualAmount');
    const hasLegacyTotalAmount = Object.hasOwn(payload, 'totalAmount');
    if (hasActualAmount === hasLegacyTotalAmount) {
      throw new AppError(400, 'Provide exactly one actual amount.');
    }
    if (
      hasActualAmount
      && !Object.hasOwn(payload, 'costAmount')
    ) {
      throw new AppError(400, 'Record costAmount is required.');
    }
  }
}

function normalizeSalePayload(payload) {
  const { totalAmount, ...fields } = payload;
  return {
    ...fields,
    actualAmount: payload.actualAmount ?? totalAmount,
  };
}

function toRecordResponse(record, type) {
  const { _id, ownerEmail, ...fields } = record;
  if (type === 'sale') {
    const { totalAmount, ...saleFields } = fields;
    const actualAmount = saleFields.actualAmount ?? totalAmount;
    const costAmount = saleFields.costAmount ?? null;
    const financials = calculateSaleFinancials({
      actualAmount,
      costAmount,
      paidAmount: saleFields.paidAmount,
    });

    return {
      id: String(_id),
      ...saleFields,
      actualAmount,
      costAmount,
      dues: financials.dues,
      status: financials.status,
      profit: financials.profit,
    };
  }

  const { dues, status } = calculateExpenseFinancials(fields, false);
  return {
    id: String(_id),
    ...fields,
    dues,
    status,
  };
}

function roundCurrencyAmount(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function getPersistedFinancialFields(type, category, financials) {
  const fields = category === 'software'
    ? { dues: financials.dues }
    : { status: financials.status };
  return type === 'sale' ? { ...fields, profit: financials.profit } : fields;
}

function calculateExpenseFinancials(record, validate = true) {
  const { totalAmount, paidAmount } = record;
  if (
    typeof totalAmount !== 'number'
    || !Number.isFinite(totalAmount)
    || totalAmount <= 0
    || typeof paidAmount !== 'number'
    || !Number.isFinite(paidAmount)
    || paidAmount < 0
  ) {
    throw new AppError(
      400,
      'Total amount must be positive and paid amount must be non-negative.',
    );
  }
  if (validate && paidAmount > totalAmount) {
    throw new AppError(400, 'Paid amount cannot exceed total amount.');
  }

  const dues = roundCurrencyAmount(Math.max(0, totalAmount - paidAmount));
  return {
    dues,
    status: dues === 0 ? 'paid' : 'remaining',
  };
}

function calculateSaleFinancials(record) {
  const { actualAmount, costAmount, paidAmount } = record;
  if (
    typeof actualAmount !== 'number'
    || !Number.isFinite(actualAmount)
    || actualAmount <= 0
    || typeof paidAmount !== 'number'
    || !Number.isFinite(paidAmount)
    || paidAmount < 0
    || (costAmount !== null
      && costAmount !== undefined
      && (typeof costAmount !== 'number' || !Number.isFinite(costAmount) || costAmount < 0))
  ) {
    throw new AppError(
      400,
      'Actual amount must be positive, paid amount must be non-negative, and cost amount must be non-negative.',
    );
  }
  const amountDue = typeof costAmount === 'number' ? costAmount : actualAmount;
  const dues = roundCurrencyAmount(Math.max(0, amountDue - paidAmount));
  const status = dues === 0 ? 'paid' : 'remaining';
  return {
    dues,
    status,
    profit: typeof costAmount === 'number' && paidAmount === costAmount
      ? roundCurrencyAmount(paidAmount - actualAmount)
      : null,
  };
}

function getSummaryMatch(ownerEmail, filters = {}) {
  const match = { ownerEmail };
  if (filters.category !== undefined) {
    if (!categories.includes(filters.category)) {
      throw new AppError(400, 'Record category is invalid.');
    }
    match.category = filters.category;
  }

  const { startDate, endDate } = filters;
  if (startDate !== undefined || endDate !== undefined) {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (
      typeof startDate !== 'string'
      || !datePattern.test(startDate)
      || typeof endDate !== 'string'
      || !datePattern.test(endDate)
      || startDate > endDate
    ) {
      throw new AppError(400, 'A valid start and end date range is required.');
    }
    match.date = { $gte: startDate, $lte: endDate };
  }

  return match;
}

function handleModelError(error) {
  if (
    error instanceof mongoose.Error.ValidationError
    || error instanceof mongoose.Error.StrictModeError
    || error instanceof mongoose.Error.CastError
  ) {
    throw new AppError(400, 'Record data is invalid.');
  }

  throw error;
}

function getModel(type) {
  if (type === 'sale') {
    return Sale;
  }
  if (type === 'expense') {
    return Expense;
  }

  throw new Error('Unsupported commerce record type.');
}

export async function listCommerceRecords(type, ownerEmail) {
  return appCache.getOrSet(`commerce:${type}:${ownerEmail}:list`, async () => {
    const Model = getModel(type);
    const records = await Model.find({ ownerEmail })
      .sort({ date: -1, _id: -1 })
      .select('-ownerEmail')
      .lean();

    return records.map((record) => toRecordResponse(record, type));
  });
}

export async function getCommerceSummary(type, ownerEmail, filters = {}) {
  const match = getSummaryMatch(ownerEmail, filters);
  const cacheKey = `commerce:${type}:${ownerEmail}:summary:${filters.category ?? 'all'}:${filters.startDate ?? ''}:${filters.endDate ?? ''}`;

  return appCache.getOrSet(cacheKey, async () => {
    const Model = getModel(type);
    const amountExpression = type === 'sale'
      ? { $ifNull: ['$actualAmount', '$totalAmount'] }
      : '$totalAmount';
    const duesAmountExpression = type === 'sale'
      ? { $ifNull: ['$costAmount', amountExpression] }
      : amountExpression;
    const totalProfitExpression = type === 'sale'
      ? {
        $sum: {
          $cond: [
            {
              $and: [
                { $isNumber: '$costAmount' },
                { $eq: ['$paidAmount', '$costAmount'] },
              ],
            },
            {
              $round: [
                { $subtract: ['$paidAmount', amountExpression] },
                2,
              ],
            },
            0,
          ],
        },
      }
      : { $sum: 0 };
    const totalCostAmountExpression = type === 'sale'
      ? { $sum: '$costAmount' }
      : { $sum: 0 };
    const [summary] = await Model.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalAmount: { $sum: amountExpression },
          totalCostAmount: totalCostAmountExpression,
          paidAmount: { $sum: '$paidAmount' },
          totalDues: {
            $sum: {
              $round: [
                {
                  $cond: [
                    { $gt: [{ $subtract: [duesAmountExpression, '$paidAmount'] }, 0] },
                    { $subtract: [duesAmountExpression, '$paidAmount'] },
                    0,
                  ],
                },
                2,
              ],
            },
          },
          dueRecords: {
            $sum: {
              $cond: [{ $lt: ['$paidAmount', duesAmountExpression] }, 1, 0],
            },
          },
          totalProfit: totalProfitExpression,
        },
      },
      { $project: { _id: 0 } },
    ]);

    return summary ?? {
      totalRecords: 0,
      totalAmount: 0,
      totalCostAmount: 0,
      paidAmount: 0,
      totalDues: 0,
      dueRecords: 0,
      totalProfit: 0,
    };
  });
}

export async function createCommerceRecord(type, ownerEmail, payload) {
  assertPayload(type, payload);
  const Model = getModel(type);
  const recordPayload = type === 'sale' ? normalizeSalePayload(payload) : payload;
  const financials = type === 'sale'
    ? calculateSaleFinancials(recordPayload)
    : calculateExpenseFinancials(recordPayload);

  let record;
  try {
    record = new Model({
      ...recordPayload,
      ...getPersistedFinancialFields(
        type,
        payload.category,
        financials,
      ),
      ownerEmail,
    });
    await record.save();
  } catch (error) {
    handleModelError(error);
  }

  appCache.invalidatePrefix(`commerce:${type}:${ownerEmail}:`);
  return toRecordResponse(record.toObject(), type);
}

export async function updateCommerceRecord(type, ownerEmail, recordId, payload) {
  if (!mongoose.isValidObjectId(recordId)) {
    throw new AppError(400, 'Record ID is invalid.');
  }
  assertPayload(type, payload);
  const Model = getModel(type);
  const recordPayload = type === 'sale' ? normalizeSalePayload(payload) : payload;
  const financials = type === 'sale'
    ? calculateSaleFinancials(recordPayload)
    : calculateExpenseFinancials(recordPayload);

  let candidate;
  try {
    candidate = new Model({
      ...recordPayload,
      ...getPersistedFinancialFields(
        type,
        payload.category,
        financials,
      ),
      ownerEmail,
    });
    await candidate.validate();
  } catch (error) {
    handleModelError(error);
  }

  const values = candidate.toObject();
  delete values._id;
  delete values.ownerEmail;
  const unusedFields = candidate.category === 'software'
    ? { series: 1, status: 1 }
    : { name: 1, dues: 1 };
  for (const field of Object.keys(unusedFields)) {
    delete values[field];
  }

  let updatedRecord;
  try {
    updatedRecord = await Model.findOneAndUpdate(
      { _id: recordId, ownerEmail },
      {
        $set: values,
        $unset: unusedFields,
      },
      { returnDocument: 'after', runValidators: true },
    )
      .select('-ownerEmail')
      .lean();
  } catch (error) {
    handleModelError(error);
  }

  if (!updatedRecord) {
    throw new AppError(404, 'Record not found.');
  }

  appCache.invalidatePrefix(`commerce:${type}:${ownerEmail}:`);
  return toRecordResponse(updatedRecord, type);
}

export async function deleteCommerceRecord(type, ownerEmail, recordId) {
  if (!mongoose.isValidObjectId(recordId)) {
    throw new AppError(400, 'Record ID is invalid.');
  }

  const Model = getModel(type);
  const result = await Model.deleteOne({ _id: recordId, ownerEmail });
  if (result.deletedCount === 0) {
    throw new AppError(404, 'Record not found.');
  }

  appCache.invalidatePrefix(`commerce:${type}:${ownerEmail}:`);
}
