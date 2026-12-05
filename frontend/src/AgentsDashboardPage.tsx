import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Phone, Plus, Users, X } from 'lucide-react'
import AppShell from './components/AppShell'
import type { Agent } from './agents'
import { createAgent, listAgents } from './services/agents.api'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
  style: 'currency',
  currency: 'INR',
})

function AgentsDashboardPage() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notice, setNotice] = useState('')
  const [isAddFormOpen, setIsAddFormOpen] = useState(false)

  useEffect(() => {
    let isMounted = true
    listAgents()
      .then((loadedAgents) => {
        if (isMounted) {
          setAgents(loadedAgents)
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setNotice(error instanceof Error ? error.message : 'Unable to load agents.')
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return agents
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) || a.phone.toLowerCase().includes(q),
    )
  }, [agents, searchQuery])

  const summary = useMemo(() => {
    const totalRecords = agents.reduce((s, a) => s + a.records.length, 0)
    const totalVolume = agents.reduce(
      (s, a) => s + a.records.reduce((rs, r) => rs + r.totalAmount, 0),
      0,
    )
    const totalDues = agents.reduce(
      (s, a) => s + a.records.reduce((rs, r) => rs + r.remainingDues, 0),
      0,
    )
    return { totalRecords, totalVolume, totalDues }
  }, [agents])

  async function handleAddAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    if (!trimmedName) {
      setNotice('Enter the agent’s name.')
      return
    }

    const phoneDigits = phone.replace(/\D/g, '').length
    if (phoneDigits < 7 || phoneDigits > 15) {
      setNotice('Enter a phone number with 7 to 15 digits.')
      return
    }

    setIsSaving(true)
    try {
      const newAgent = await createAgent(trimmedName, phone.trim())
      setAgents((currentAgents) => [...currentAgents, newAgent])
      setName('')
      setPhone('')
      setNotice('')
      setIsAddFormOpen(false)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save this agent.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AppShell
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search agents by name or phone..."
      searchQuery={searchQuery}
    >
      <div className="space-y-4 lg:space-y-5">
        {/* Header Card */}
        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/50 uppercase">
                Contact & Desk Directory
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-[28px]">
                Your Agents
              </h1>
              <p className="mt-1 text-sm text-[#232E32]/60">
                Manage agent contacts, journey PNRs, and outstanding payments in one place.
              </p>
            </div>
            <button
              type="button"
              aria-expanded={isAddFormOpen}
              onClick={() => {
                setIsAddFormOpen((prev) => !prev)
                setNotice('')
              }}
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#1B47DB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-6px_rgba(27,71,219,0.45)] transition-colors hover:bg-[#1539B5] sm:self-auto"
            >
              {isAddFormOpen ? (
                <>
                  <X className="h-4 w-4" />
                  Close Form
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add Agent
                </>
              )}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#232E32]/8 pt-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#EBEBEC]/60 p-4">
              <p className="text-xs font-medium text-[#232E32]/60">Total Agents</p>
              <p className="mt-1 text-2xl font-bold text-[#232E32] tabular-nums">
                {agents.length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#94B5E3]/20 p-4">
              <p className="text-xs font-medium text-[#232E32]/60">
                Recorded PNR Volume
              </p>
              <p className="mt-1 text-2xl font-bold text-[#1B47DB] tabular-nums">
                {currencyFormatter.format(summary.totalVolume)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#B26552]/12 p-4">
              <p className="text-xs font-medium text-[#232E32]/60">
                Pending Agent Dues
              </p>
              <p className="mt-1 text-2xl font-bold text-[#B26552] tabular-nums">
                {currencyFormatter.format(summary.totalDues)}
              </p>
            </div>
          </div>
        </section>

        {/* Add Agent Panel */}
        {isAddFormOpen && (
          <section className="rounded-[24px] border border-[#1B47DB]/20 bg-white p-5 shadow-[0_10px_30px_rgba(27,71,219,0.08)] sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#232E32]">Add an agent</h2>
              <p className="text-xs text-[#232E32]/55">
                Enter the agent’s full name and phone number.
              </p>
            </div>

            <form
              className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end"
              onSubmit={handleAddAgent}
            >
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#232E32]/75"
                  htmlFor="agentName"
                >
                  Agent name
                </label>
                <input
                  autoComplete="name"
                  id="agentName"
                  maxLength={80}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter full name"
                  required
                  value={name}
                  className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#232E32]/75"
                  htmlFor="agentPhone"
                >
                  Phone number
                </label>
                <input
                  autoComplete="tel"
                  id="agentPhone"
                  inputMode="tel"
                  maxLength={24}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                  required
                  type="tel"
                  value={phone}
                  className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSaving || isLoading}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1B47DB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1539B5]"
              >
                <Plus className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save Agent'}
              </button>
            </form>
            {notice && (
              <p
                aria-live="polite"
                role="status"
                className="mt-3 rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
              >
                {notice}
              </p>
            )}
          </section>
        )}

        {/* Agents Table Card */}
        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                Your Directory
              </p>
              <h2 className="text-lg font-bold text-[#232E32]">All agents</h2>
            </div>
            <span className="rounded-full bg-[#EBEBEC] px-3 py-1 text-xs font-semibold text-[#232E32]">
              {filteredAgents.length} total
            </span>
          </div>

          {isLoading ? (
            <p className="py-12 text-center text-sm text-[#232E32]/60">
              Loading agents...
            </p>
          ) : notice && agents.length === 0 ? (
            <p
              aria-live="polite"
              role="alert"
              className="py-12 text-center text-sm font-medium text-[#B26552]"
            >
              {notice}
            </p>
          ) : filteredAgents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#232E32]/8 text-[11px] font-bold tracking-[0.08em] text-[#232E32]/45 uppercase">
                    <th className="pb-3 pr-4">Agent Name</th>
                    <th className="pb-3 pr-4">Phone Number</th>
                    <th className="pb-3 pr-4">Journeys</th>
                    <th className="pb-3 pr-4">Open Dues</th>
                    <th className="pb-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232E32]/6 text-sm">
                  {filteredAgents.map((agent) => {
                    const dues = agent.records.reduce(
                      (s, r) => s + r.remainingDues,
                      0,
                    )
                    return (
                      <tr
                        key={agent.id}
                        className="transition-colors hover:bg-[#EBEBEC]/35"
                      >
                        <td className="py-3.5 pr-4">
                          <Link
                            to={`/agents/${agent.id}`}
                            className="flex items-center gap-3 font-semibold text-[#232E32] hover:text-[#1B47DB]"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B47DB]/10 text-xs font-bold text-[#1B47DB]">
                              {agent.name.charAt(0).toUpperCase()}
                            </span>
                            {agent.name}
                          </Link>
                        </td>
                        <td className="py-3.5 pr-4">
                          <a
                            href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#232E32]/75 hover:text-[#1B47DB]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#232E32]/45" />
                            {agent.phone}
                          </a>
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-[#232E32] tabular-nums">
                          {agent.records.length}{' '}
                          {agent.records.length === 1 ? 'record' : 'records'}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold tabular-nums">
                          {dues > 0 ? (
                            <span className="rounded-full bg-[#B26552]/14 px-2.5 py-1 text-[#B26552]">
                              {currencyFormatter.format(dues)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#1B47DB]/10 px-2.5 py-1 text-[#1B47DB]">
                              Paid
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            to={`/agents/${agent.id}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#232E32]/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#232E32] transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
                          >
                            View details
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBEBEC] text-[#232E32]/50">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#232E32]">
                No agents found
              </h3>
              <p className="mt-1 text-xs text-[#232E32]/60">
                Try clearing your search or click Add Agent above.
              </p>
            </div>
          )}

          <p className="mt-4 border-t border-[#232E32]/8 pt-3 text-xs text-[#232E32]/45">
            Agent contacts and journey records are saved to your account.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export default AgentsDashboardPage
