import mongoose from 'mongoose';
import { Agent } from '../models/agent.model.js';
import { AppError } from '../utils/AppError.js';

const createFields = ['name', 'phone'];
const updateFields = ['name', 'phone', 'records'];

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

function toAgentResponse(agent) {
  return {
    id: String(agent._id),
    name: agent.name,
    phone: agent.phone,
    records: agent.records.map((record) => ({
      id: record.id,
      journeyDate: record.journeyDate,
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
    })),
  };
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
  const agents = await Agent.find({ ownerEmail })
    .sort({ _id: 1 })
    .select('name phone records')
    .lean();

  return agents.map(toAgentResponse);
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

  return toAgentResponse(agent);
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
      records: payload.records,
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
}
