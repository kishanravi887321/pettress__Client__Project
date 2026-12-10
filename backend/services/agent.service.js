import mongoose from 'mongoose';
import { Agent } from '../models/agent.model.js';
import { AppError } from '../utils/AppError.js';
import { appCache } from '../utils/memoryCache.js';

const createFields = ['name', 'phone'];
const updateFields = ['name', 'phone', 'records'];
const journeyQuotas = [
  'Tatkal',
  'Premium Tatkal',
  'General (Opening)',
  'Counter',
  'VIP',
];
const journeyRecordsPageSize = 20;

function assertPayload(payload, allowedFields) {
  if (
    typeof payload !== 'object'
    || payload === null
    || Array.isArray(payload)
  ) {
    throw new AppError(400, 'Agent data must be an object.');
  }

  if (Object.keys(payload).some((field) => !allowedFields.includes(field))) {
    throw new AppError(400, 'Agent data contains an unsupported field.');
  }

  for (const field of allowedFields) {
    if (!Object.hasOwn(payload, field)) {
      throw new AppError(400, `Agent ${field} is required.`);
    }
  }
}

function roundCurrencyAmount(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function calculateJourneyFinancials(record) {
  if (
    typeof record !== 'object'
    || record === null
    || Array.isArray(record)
  ) {
    return record;
  }

  const amounts = [record.farePrice, record.totalAmount, record.paymentReceived];
  if (
    amounts.some(
      (amount) => typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0,
    )
  ) {
    throw new AppError(400, 'Booking financial inputs must be valid non-negative numbers.');
  }

  if (record.farePrice > record.totalAmount) {
    throw new AppError(400, 'Fare price cannot exceed total amount.');
  }
  if (record.paymentReceived > record.totalAmount) {
    throw new AppError(400, 'Payment received cannot exceed total amount.');
  }

  const remainingDues = roundCurrencyAmount(
    record.totalAmount - record.paymentReceived,
  );
  return {
    ...record,
    remainingDues,
    profit: roundCurrencyAmount(record.totalAmount - record.farePrice),
    paymentStatus: remainingDues === 0 ? 'paid' : 'remaining',
  };
}

function toAgentResponse(agent) {
  return {
    id: String(agent._id),
    name: agent.name,
    phone: agent.phone,
    records: agent.records.map(toJourneyRecordResponse),
  };
}

function toJourneyRecordResponse(record) {
  return {
    id: record.id,
    bookingDate: record.bookingDate ?? record.journeyDate,
    pnr: record.pnr,
    from: record.from,
    to: record.to,
    passengerCount: record.passengerCount,
    quota: record.quota,
    farePrice: record.farePrice,
    totalAmount: record.totalAmount,
    paymentReceived: record.paymentReceived,
    remainingDues: record.remainingDues,
    profit: record.profit,
    paymentMethod: record.paymentMethod,
    paymentStatus: record.paymentStatus,
  };
}

function toAgentSummary(agent) {
  return {
    id: String(agent._id),
    name: agent.name,
    phone: agent.phone,
    totalRecords: agent.totalRecords,
    totalVolume: agent.totalVolume,
    totalDues: agent.totalDues,
    totalProfit: agent.totalProfit,
  };
}

function agentSummaryPipeline(match) {
  return [
    { $match: match },
    { $sort: { _id: 1 } },
    {
      $project: {
        name: 1,
        phone: 1,
        totalRecords: { $size: { $ifNull: ['$records', []] } },
        totalVolume: {
          $sum: {
            $map: {
              input: { $ifNull: ['$records', []] },
              as: 'record',
              in: '$$record.totalAmount',
            },
          },
        },
        totalDues: {
          $sum: {
            $map: {
              input: { $ifNull: ['$records', []] },
              as: 'record',
              in: {
                $round: [
                  {
                    $subtract: [
                      '$$record.totalAmount',
                      '$$record.paymentReceived',
                    ],
                  },
                  2,
                ],
              },
            },
          },
        },
        totalProfit: {
          $sum: {
            $map: {
              input: { $ifNull: ['$records', []] },
              as: 'record',
              in: {
                $cond: [
                  { $gte: ['$$record.paymentReceived', '$$record.totalAmount'] },
                  {
                    $round: [
                      {
                        $subtract: [
                          '$$record.totalAmount',
                          '$$record.farePrice',
                        ],
                      },
                      2,
                    ],
                  },
                  0,
                ],
              },
            },
          },
        },
      },
    },
  ];
}

function parsePage(value) {
  if (value === undefined) {
    return 1;
  }
  const page = Number(value);
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new AppError(400, 'Page must be a positive integer.');
  }
  return page;
}

function handleModelError(error) {
  if (
    error instanceof mongoose.Error.ValidationError
    || error instanceof mongoose.Error.StrictModeError
    || error instanceof mongoose.Error.CastError
  ) {
    throw new AppError(400, 'Agent data is invalid.');
  }

  throw error;
}

export async function listAgents(ownerEmail) {
  return appCache.getOrSet(`agents:${ownerEmail}:list`, async () => {
    const agents = await Agent.find({ ownerEmail })
      .sort({ _id: 1 })
      .select('name phone records')
      .lean();

    return agents.map(toAgentResponse);
  });
}

export async function listAgentSummaries(ownerEmail) {
  return appCache.getOrSet(`agents:${ownerEmail}:summaries`, async () => {
    const summaries = await Agent.aggregate(agentSummaryPipeline({ ownerEmail }));
    return summaries.map(toAgentSummary);
  });
}

export async function getAgentSummary(ownerEmail, agentId) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }

  return appCache.getOrSet(`agents:${ownerEmail}:summary:${agentId}`, async () => {
    const [summary] = await Agent.aggregate(agentSummaryPipeline({
      _id: new mongoose.Types.ObjectId(agentId),
      ownerEmail,
    }));
    if (!summary) {
      throw new AppError(404, 'Agent not found.');
    }
    return toAgentSummary(summary);
  });
}

export async function listAgentRecords(ownerEmail, agentId, { page, quota }) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }
  const currentPage = parsePage(page);
  if (quota !== undefined && !journeyQuotas.includes(quota)) {
    throw new AppError(400, 'Booking type is invalid.');
  }

  return appCache.getOrSet(
    `agents:${ownerEmail}:records:${agentId}:${currentPage}:${quota ?? 'all'}`,
    async () => {
      const match = {
        _id: new mongoose.Types.ObjectId(agentId),
        ownerEmail,
      };
      const recordFilter = quota ? [{ $match: { 'records.quota': quota } }] : [];
      const [result] = await Agent.aggregate([
        { $match: match },
        {
          $facet: {
            records: [
              { $unwind: '$records' },
              ...recordFilter,
              {
                $sort: {
                  'records.bookingDate': -1,
                  'records.journeyDate': -1,
                  'records.id': 1,
                },
              },
              { $skip: (currentPage - 1) * journeyRecordsPageSize },
              { $limit: journeyRecordsPageSize },
              { $replaceRoot: { newRoot: '$records' } },
            ],
            count: [
              { $unwind: '$records' },
              ...recordFilter,
              { $count: 'totalRecords' },
            ],
          },
        },
      ]);
      if (!result) {
        throw new AppError(404, 'Agent not found.');
      }

      const totalRecords = result.count[0]?.totalRecords ?? 0;
      return {
        records: result.records.map(toJourneyRecordResponse),
        page: currentPage,
        pageSize: journeyRecordsPageSize,
        totalRecords,
        totalPages: Math.ceil(totalRecords / journeyRecordsPageSize),
      };
    },
  );
}

export async function createAgent(ownerEmail, payload) {
  assertPayload(payload, createFields);

  let agent;
  try {
    agent = new Agent({
      ownerEmail,
      name: payload.name,
      phone: payload.phone,
    });
    await agent.save();
  } catch (error) {
    handleModelError(error);
  }

  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
  return toAgentResponse(agent);
}

async function validateJourneyRecord(ownerEmail, agent, payload) {
  if (
    typeof payload !== 'object'
    || payload === null
    || Array.isArray(payload)
  ) {
    throw new AppError(400, 'Booking record must be an object.');
  }

  let candidate;
  try {
    candidate = new Agent({
      ownerEmail,
      name: agent.name,
      phone: agent.phone,
      records: [calculateJourneyFinancials(payload)],
    });
    await candidate.validate();
  } catch (error) {
    handleModelError(error);
  }
  return candidate.records[0];
}

export async function createAgentRecord(ownerEmail, agentId, payload) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }
  const agent = await Agent.findOne({ _id: agentId, ownerEmail });
  if (!agent) {
    throw new AppError(404, 'Agent not found.');
  }

  const record = await validateJourneyRecord(ownerEmail, agent, {
    ...payload,
    id: new mongoose.Types.ObjectId().toString(),
  });
  agent.records.push(record.toObject());
  try {
    await agent.save();
  } catch (error) {
    handleModelError(error);
  }
  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
  return toJourneyRecordResponse(agent.records[agent.records.length - 1]);
}

export async function updateAgentRecord(ownerEmail, agentId, recordId, payload) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }
  const agent = await Agent.findOne({ _id: agentId, ownerEmail });
  if (!agent) {
    throw new AppError(404, 'Agent not found.');
  }

  const recordIndex = agent.records.findIndex((record) => record.id === recordId);
  if (recordIndex === -1) {
    throw new AppError(404, 'Booking record not found.');
  }
  const record = await validateJourneyRecord(ownerEmail, agent, payload);
  agent.records[recordIndex].set(record.toObject());
  try {
    await agent.save();
  } catch (error) {
    handleModelError(error);
  }
  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
  return toJourneyRecordResponse(agent.records[recordIndex]);
}

export async function deleteAgentRecord(ownerEmail, agentId, recordId) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }
  if (typeof recordId !== 'string' || recordId.trim().length === 0) {
    throw new AppError(400, 'Booking record ID is invalid.');
  }

  const updatedAgent = await Agent.findOneAndUpdate(
    { _id: agentId, ownerEmail, 'records.id': recordId },
    { $pull: { records: { id: recordId } } },
    { returnDocument: 'after' },
  )
    .select('_id')
    .lean();

  if (!updatedAgent) {
    throw new AppError(404, 'Booking record not found.');
  }

  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
}

export async function updateAgent(ownerEmail, agentId, payload) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }
  assertPayload(payload, updateFields);

  let candidate;
  try {
    candidate = new Agent({
      ownerEmail,
      name: payload.name,
      phone: payload.phone,
      records: Array.isArray(payload.records)
        ? payload.records.map(calculateJourneyFinancials)
        : payload.records,
    });
    await candidate.validate();
  } catch (error) {
    handleModelError(error);
  }

  const updatedAgent = await Agent.findOneAndUpdate(
    { _id: agentId, ownerEmail },
    {
      $set: {
        name: candidate.name,
        phone: candidate.phone,
        records: candidate.records.map((record) => record.toObject()),
      },
    },
    { returnDocument: 'after', runValidators: true },
  )
    .select('name phone records')
    .lean();

  if (!updatedAgent) {
    throw new AppError(404, 'Agent not found.');
  }

  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
  return toAgentResponse(updatedAgent);
}

export async function deleteAgent(ownerEmail, agentId) {
  if (!mongoose.isValidObjectId(agentId)) {
    throw new AppError(400, 'Agent ID is invalid.');
  }

  const result = await Agent.deleteOne({ _id: agentId, ownerEmail });
  if (result.deletedCount === 0) {
    throw new AppError(404, 'Agent not found.');
  }
  appCache.invalidatePrefix(`agents:${ownerEmail}:`);
}
