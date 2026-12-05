import type { Agent, AgentRecord } from '../agents'
import { authenticatedApiFetch } from './auth.api'

const validQuotas = new Set([
  'Tatkal',
  'Premium Tatkal',
  'General (Opening)',
  'Counter',
  'VIP',
])
const validPaymentMethods = new Set(['Cash', 'UPI', 'Bank transfer', 'Card', 'Other'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAgentRecord(value: unknown): value is AgentRecord {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.journeyDate === 'string'
    && typeof value.pnr === 'string'
    && typeof value.from === 'string'
    && typeof value.to === 'string'
    && typeof value.passengerCount === 'number'
    && Number.isInteger(value.passengerCount)
    && value.passengerCount > 0
    && typeof value.quota === 'string'
    && validQuotas.has(value.quota)
    && typeof value.farePrice === 'number'
    && Number.isFinite(value.farePrice)
    && value.farePrice >= 0
    && typeof value.totalAmount === 'number'
    && Number.isFinite(value.totalAmount)
    && value.totalAmount >= 0
    && typeof value.paymentReceived === 'number'
    && Number.isFinite(value.paymentReceived)
    && value.paymentReceived >= 0
    && typeof value.remainingDues === 'number'
    && Number.isFinite(value.remainingDues)
    && value.remainingDues >= 0
    && typeof value.profit === 'number'
    && Number.isFinite(value.profit)
    && value.profit >= 0
    && typeof value.paymentMethod === 'string'
    && validPaymentMethods.has(value.paymentMethod)
    && (value.paymentStatus === 'paid' || value.paymentStatus === 'remaining')
}

function isAgent(value: unknown): value is Agent {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.phone === 'string'
    && Array.isArray(value.records)
    && value.records.every(isAgentRecord)
}

async function readPayload(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    throw new Error('The server returned an invalid agent response.')
  }
}

function getErrorMessage(payload: unknown): string {
  if (
    isRecord(payload)
    && isRecord(payload.error)
    && typeof payload.error.message === 'string'
  ) {
    return payload.error.message
  }

  return 'Unable to load agent data.'
}

export async function listAgents(): Promise<Agent[]> {
  const response = await authenticatedApiFetch('/agents')
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !Array.isArray(payload.data.agents)) {
    throw new Error('The server returned invalid agent data.')
  }
  if (!payload.data.agents.every(isAgent)) {
    throw new Error('The server returned invalid agent data.')
  }

  return payload.data.agents
}

export async function createAgent(name: string, phone: string): Promise<Agent> {
  const response = await authenticatedApiFetch('/agents', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, phone }),
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isAgent(payload.data.agent)) {
    throw new Error('The server returned invalid agent data.')
  }

  return payload.data.agent
}

export async function updateAgent(agent: Agent): Promise<Agent> {
  const response = await authenticatedApiFetch(
    `/agents/${encodeURIComponent(agent.id)}`,
    {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: agent.name,
        phone: agent.phone,
        records: agent.records,
      }),
    },
  )
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isAgent(payload.data.agent)) {
    throw new Error('The server returned invalid agent data.')
  }

  return payload.data.agent
}

export async function deleteAgent(agentId: string): Promise<void> {
  const response = await authenticatedApiFetch(
    `/agents/${encodeURIComponent(agentId)}`,
    { method: 'DELETE' },
  )

  if (!response.ok) {
    const payload = await readPayload(response)
    throw new Error(getErrorMessage(payload))
  }
}
