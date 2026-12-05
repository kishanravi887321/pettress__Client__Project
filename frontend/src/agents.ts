export type PaymentMethod = 'Cash' | 'UPI' | 'Bank transfer' | 'Card' | 'Other'
export type PaymentStatus = 'advance' | 'remaining'

export type AgentRecord = {
  id: string
  journeyDate: string
  pnr: string
  from: string
  to: string
  passengerCount: number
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
      paymentMethod: 'UPI',
      paymentStatus: 'advance',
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
      paymentMethod: 'Cash',
      paymentStatus: 'remaining',
    }],
  },
  { id: 'demo-agent-3', name: 'Kabir Patel', phone: '+91 00000 10003', records: [] },
]

type AgentContact = Pick<Agent, 'id' | 'name' | 'phone'>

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

function isAgentRecord(value: unknown): value is AgentRecord {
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
    && 'paymentMethod' in value
    && ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other'].includes(String(value.paymentMethod))
    && 'paymentStatus' in value
    && ['advance', 'remaining'].includes(String(value.paymentStatus))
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
    if (!Array.isArray(records) || !records.every(isAgentRecord)) {
      throw new Error('Saved journey records are invalid. Clear the saved agent list and try again.')
    }

    agents.push({
      id: value.id,
      name: value.name,
      phone: value.phone,
      records,
    })
  }

  saveAgents(agents)
  return agents
}

export function saveAgents(agents: Agent[]) {
  localStorage.setItem(agentStorageKey, JSON.stringify(agents))
}
