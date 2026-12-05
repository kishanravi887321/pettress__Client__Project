import mongoose from 'mongoose';
import { Expense } from '../models/expense.model.js';
import { Sale } from '../models/sale.model.js';
import { AppError } from '../utils/AppError.js';

const categories = ['software', 'vps', 'ip'];

function getAllowedFields(type, category) {
  const commonFields = type === 'sale'
    ? ['category', 'customerName', 'customerPhone', 'date', 'totalAmount', 'paidAmount']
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

  for (const field of allowedFields) {
    if (!Object.hasOwn(payload, field)) {
      throw new AppError(400, `Record ${field} is required.`);
    }
  }
}

function toRecordResponse(record) {
  const { _id, ownerEmail, ...fields } = record;
  return {
    id: String(_id),
    ...fields,
  };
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
  const Model = getModel(type);
  const records = await Model.find({ ownerEmail })
    .sort({ date: -1, _id: -1 })
    .select('-ownerEmail')
    .lean();

  return records.map(toRecordResponse);
}

export async function createCommerceRecord(type, ownerEmail, payload) {
  assertPayload(type, payload);
  const Model = getModel(type);

  let record;
  try {
    record = new Model({ ...payload, ownerEmail });
    await record.save();
  } catch (error) {
    handleModelError(error);
  }

  return toRecordResponse(record.toObject());
}

export async function updateCommerceRecord(type, ownerEmail, recordId, payload) {
  if (!mongoose.isValidObjectId(recordId)) {
    throw new AppError(400, 'Record ID is invalid.');
  }
  assertPayload(type, payload);
  const Model = getModel(type);

  let candidate;
  try {
    candidate = new Model({ ...payload, ownerEmail });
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

  return toRecordResponse(updatedRecord);
}
