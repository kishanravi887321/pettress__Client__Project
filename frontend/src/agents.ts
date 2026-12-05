export type Agent = {
  id: string
  name: string
  phone: string
}

const agentStorageKey = 'train-info-agents'

const demoAgents: Agent[] = [
  { id: 'demo-agent-1', name: 'Aarav Sharma', phone: '+91 00000 10001' },
  { id: 'demo-agent-2', name: 'Meera Iyer', phone: '+91 00000 10002' },
  { id: 'demo-agent-3', name: 'Kabir Patel', phone: '+91 00000 10003' },
]

function isAgent(value: unknown): value is Agent {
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

export function loadAgents(): Agent[] {
  const savedAgents = localStorage.getItem(agentStorageKey)

  if (savedAgents === null) {
    localStorage.setItem(agentStorageKey, JSON.stringify(demoAgents))
    return demoAgents
  }

  const parsedAgents: unknown = JSON.parse(savedAgents)
  if (!Array.isArray(parsedAgents) || !parsedAgents.every(isAgent)) {
    throw new Error('Saved agent data is invalid. Clear the saved agent list and try again.')
  }

  return parsedAgents
}

export function saveAgents(agents: Agent[]) {
  localStorage.setItem(agentStorageKey, JSON.stringify(agents))
}
