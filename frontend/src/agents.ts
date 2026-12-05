export type PaymentMethod = 'Cash' | 'UPI' | 'Bank transfer' | 'Card' | 'Other'
export type PaymentStatus = 'paid' | 'remaining'
export type JourneyQuota = 'Tatkal' | 'Premium Tatkal' | 'General (Opening)' | 'Counter' | 'VIP'

export type AgentRecord = {
  id: string
  journeyDate: string
  pnr: string
  from: string
  to: string
  passengerCount: number
  quota: JourneyQuota
  farePrice: number
  totalAmount: number
  paymentReceived: number
  remainingDues: number
  profit: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
}

export type Agent = {
  id: string
  name: string
  phone: string
  records: AgentRecord[]
}

const agentStorageKey = 'train-info-agents'

const demoAgents: Agent[] = [
  {
    id: 'demo-agent-1',
    name: 'Aarav Sharma',
    phone: '+91 00000 10001',
    records: [{
      id: 'demo-record-1',
      journeyDate: '2026-12-18',
      pnr: 'DEMO-PNR-101',
      from: 'Mumbai Central',
      to: 'Ahmedabad Junction',
      passengerCount: 2,
      quota: 'Tatkal',
      farePrice: 1800,
      totalAmount: 2200,
      paymentReceived: 1000,
      remainingDues: 1200,
      profit: 400,
      paymentMethod: 'UPI',
      paymentStatus: 'remaining',
    }],
  },
  {
    id: 'demo-agent-2',
    name: 'Meera Iyer',
    phone: '+91 00000 10002',
    records: [{
      id: 'demo-record-2',
      journeyDate: '2026-12-22',
      pnr: 'DEMO-PNR-102',
      from: 'Bengaluru City',
      to: 'Chennai Central',
      passengerCount: 1,
      quota: 'General (Opening)',
      farePrice: 780,
      totalAmount: 950,
      paymentReceived: 950,
      remainingDues: 0,
      profit: 170,
      paymentMethod: 'Cash',
      paymentStatus: 'paid',
    }],
  },
  { id: 'demo-agent-3', name: 'Kabir Patel', phone: '+91 00000 10003', records: [] },
]

type AgentContact = Pick<Agent, 'id' | 'name' | 'phone'>

type LegacyAgentRecord = Omit<
  AgentRecord,
  'quota' | 'farePrice' | 'totalAmount' | 'paymentReceived' | 'remainingDues' | 'profit' | 'paymentStatus'
> & {
  paymentStatus: 'advance' | 'remaining'
}

type AgentRecordWithoutQuota = Omit<AgentRecord, 'quota'>

const financialFields = ['farePrice', 'totalAmount', 'paymentReceived', 'remainingDues', 'profit'] as const

function isAgentContact(value: unknown): value is AgentContact {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return 'id' in value
    && typeof value.id === 'string'
    && 'name' in value
    && typeof value.name === 'string'
    && 'phone' in value
    && typeof value.phone === 'string'
}

function isAgentRecordDetails(value: unknown): value is AgentRecordWithoutQuota {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return 'id' in value
    && typeof value.id === 'string'
    && 'journeyDate' in value
    && typeof value.journeyDate === 'string'
    && 'pnr' in value
    && typeof value.pnr === 'string'
    && 'from' in value
    && typeof value.from === 'string'
    && 'to' in value
    && typeof value.to === 'string'
    && 'passengerCount' in value
    && typeof value.passengerCount === 'number'
    && Number.isInteger(value.passengerCount)
    && value.passengerCount > 0
    && 'farePrice' in value
    && typeof value.farePrice === 'number'
    && Number.isFinite(value.farePrice)
    && value.farePrice >= 0
    && 'totalAmount' in value
    && typeof value.totalAmount === 'number'
    && Number.isFinite(value.totalAmount)
    && value.totalAmount >= 0
    && 'paymentReceived' in value
    && typeof value.paymentReceived === 'number'
    && Number.isFinite(value.paymentReceived)
    && value.paymentReceived >= 0
    && 'remainingDues' in value
    && typeof value.remainingDues === 'number'
    && Number.isFinite(value.remainingDues)
    && value.remainingDues >= 0
    && 'profit' in value
    && typeof value.profit === 'number'
    && Number.isFinite(value.profit)
    && value.profit >= 0
    && 'paymentMethod' in value
    && ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other'].includes(String(value.paymentMethod))
    && 'paymentStatus' in value
    && ['paid', 'remaining'].includes(String(value.paymentStatus))
}

function isJourneyQuota(value: unknown): value is JourneyQuota {
  return value === 'Tatkal'
    || value === 'Premium Tatkal'
    || value === 'General (Opening)'
    || value === 'Counter'
    || value === 'VIP'
}

function isAgentRecord(value: unknown): value is AgentRecord {
  return isAgentRecordDetails(value)
    && 'quota' in value
    && isJourneyQuota(value.quota)
}

function isLegacyAgentRecord(value: unknown): value is LegacyAgentRecord {
  if (
    typeof value !== 'object'
    || value === null
    || 'quota' in value
    || financialFields.some((field) => field in value)
  ) {
    return false
  }

  return 'id' in value
    && typeof value.id === 'string'
    && 'journeyDate' in value
    && typeof value.journeyDate === 'string'
    && 'pnr' in value
    && typeof value.pnr === 'string'
    && 'from' in value
    && typeof value.from === 'string'
    && 'to' in value
    && typeof value.to === 'string'
    && 'passengerCount' in value
    && typeof value.passengerCount === 'number'
    && Number.isInteger(value.passengerCount)
    && value.passengerCount > 0
    && 'paymentMethod' in value
    && ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other'].includes(String(value.paymentMethod))
    && 'paymentStatus' in value
    && ['advance', 'remaining'].includes(String(value.paymentStatus))
}

function migrateLegacyRecord(record: LegacyAgentRecord): AgentRecord {
  const demoRecord = demoAgents
    .flatMap((agent) => agent.records)
    .find((sample) => sample.id === record.id)

  return {
    ...record,
    quota: demoRecord?.quota ?? 'General (Opening)',
    farePrice: demoRecord?.farePrice ?? 0,
    totalAmount: demoRecord?.totalAmount ?? 0,
    paymentReceived: demoRecord?.paymentReceived ?? 0,
    remainingDues: demoRecord?.remainingDues ?? 0,
    profit: demoRecord?.profit ?? 0,
    paymentStatus: record.paymentStatus === 'advance'
      ? 'remaining'
      : demoRecord?.paymentStatus ?? 'remaining',
  }
}

function migrateRecordWithoutQuota(record: AgentRecordWithoutQuota): AgentRecord {
  const demoQuota = demoAgents
    .flatMap((agent) => agent.records)
    .find((sample) => sample.id === record.id)?.quota

  return { ...record, quota: demoQuota ?? 'General (Opening)' }
}

export function loadAgents(): Agent[] {
  const savedAgents = localStorage.getItem(agentStorageKey)

  if (savedAgents === null) {
    localStorage.setItem(agentStorageKey, JSON.stringify(demoAgents))
    return demoAgents
  }

  const parsedAgents: unknown = JSON.parse(savedAgents)
  if (!Array.isArray(parsedAgents)) {
    throw new Error('Saved agent data is invalid. Clear the saved agent list and try again.')
  }

  const agents: Agent[] = []
  for (const value of parsedAgents) {
    if (!isAgentContact(value)) {
      throw new Error('Saved agent data is invalid. Clear the saved agent list and try again.')
    }

    const records = 'records' in value
      ? value.records
      : demoAgents.find((agent) => agent.id === value.id)?.records ?? []
    if (!Array.isArray(records)) {
      throw new Error('Saved journey records are invalid. Clear the saved agent list and try again.')
    }

    agents.push({
      id: value.id,
      name: value.name,
      phone: value.phone,
      records: records.map((record) => {
        if (isAgentRecord(record)) {
          return record
        }
        if (isAgentRecordDetails(record)) {
          if (!('quota' in record)) {
            return migrateRecordWithoutQuota(record)
          }
          throw new Error('Saved journey records are invalid. Clear the saved agent list and try again.')
        }
        if (isLegacyAgentRecord(record)) {
          return migrateLegacyRecord(record)
        }
        throw new Error('Saved journey records are invalid. Clear the saved agent list and try again.')
      }),
    })
  }

  saveAgents(agents)
  return agents
}

export function saveAgents(agents: Agent[]) {
  localStorage.setItem(agentStorageKey, JSON.stringify(agents))
}
