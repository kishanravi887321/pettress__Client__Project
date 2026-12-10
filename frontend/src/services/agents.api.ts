import type {
  Agent,
  AgentRecord,
  AgentRecordPage,
  AgentSummary,
  JourneyQuota,
  NewAgentRecord,
} from '../agents'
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
    && typeof value.bookingDate === 'string'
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

function isAgentSummary(value: unknown): value is AgentSummary {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.phone === 'string'
    && typeof value.totalRecords === 'number'
    && Number.isInteger(value.totalRecords)
    && value.totalRecords >= 0
    && typeof value.totalVolume === 'number'
    && Number.isFinite(value.totalVolume)
    && value.totalVolume >= 0
    && typeof value.totalDues === 'number'
    && Number.isFinite(value.totalDues)
    && value.totalDues >= 0
    && typeof value.totalProfit === 'number'
    && Number.isFinite(value.totalProfit)
    && value.totalProfit >= 0
}

function isAgentRecordPage(value: unknown): value is AgentRecordPage {
  return isRecord(value)
    && Array.isArray(value.records)
    && value.records.every(isAgentRecord)
    && typeof value.page === 'number'
    && Number.isInteger(value.page)
    && typeof value.pageSize === 'number'
    && Number.isInteger(value.pageSize)
    && typeof value.totalRecords === 'number'
    && Number.isInteger(value.totalRecords)
    && typeof value.totalPages === 'number'
    && Number.isInteger(value.totalPages)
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

export async function listAgentSummaries(): Promise<AgentSummary[]> {
  const response = await authenticatedApiFetch('/agents/summaries')
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (
    !isRecord(payload)
    || !isRecord(payload.data)
    || !Array.isArray(payload.data.agents)
    || !payload.data.agents.every(isAgentSummary)
  ) {
    throw new Error('The server returned invalid agent summary data.')
  }

  return payload.data.agents
}

export async function getAgentSummary(agentId: string): Promise<AgentSummary> {
  const response = await authenticatedApiFetch(
    `/agents/${encodeURIComponent(agentId)}/summary`,
  )
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isAgentSummary(payload.data.agent)) {
    throw new Error('The server returned invalid agent summary data.')
  }

  return payload.data.agent
}

export async function listAgentRecords(
  agentId: string,
  options: { page: number; quota?: JourneyQuota | 'all' },
): Promise<AgentRecordPage> {
  const searchParams = new URLSearchParams({ page: String(options.page) })
  if (options.quota && options.quota !== 'all') {
    searchParams.set('quota', options.quota)
  }
  const response = await authenticatedApiFetch(
    `/agents/${encodeURIComponent(agentId)}/records?${searchParams.toString()}`,
  )
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isAgentRecordPage(payload.data)) {
    throw new Error('The server returned invalid booking record data.')
  }

  return payload.data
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

async function saveAgentRecord(
  path: string,
  method: 'POST' | 'PUT',
  record: AgentRecord | NewAgentRecord,
): Promise<AgentRecord> {
  const response = await authenticatedApiFetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(record),
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isAgentRecord(payload.data.record)) {
    throw new Error('The server returned invalid booking record data.')
  }

  return payload.data.record
}

export function createAgentRecord(
  agentId: string,
  record: NewAgentRecord,
): Promise<AgentRecord> {
  return saveAgentRecord(
    `/agents/${encodeURIComponent(agentId)}/records`,
    'POST',
    record,
  )
}

export function updateAgentRecord(
  agentId: string,
  recordId: string,
  record: AgentRecord,
): Promise<AgentRecord> {
  return saveAgentRecord(
    `/agents/${encodeURIComponent(agentId)}/records/${encodeURIComponent(recordId)}`,
    'PUT',
    record,
  )
}

export async function deleteAgentRecord(
  agentId: string,
  recordId: string,
): Promise<void> {
  const response = await authenticatedApiFetch(
    `/agents/${encodeURIComponent(agentId)}/records/${encodeURIComponent(recordId)}`,
    { method: 'DELETE' },
  )

  if (!response.ok) {
    const payload = await readPayload(response)
    throw new Error(getErrorMessage(payload))
  }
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
