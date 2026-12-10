import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Phone,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import AppShell from './components/AppShell'
import {
  CardListSkeleton,
  SkeletonBlock,
  Spinner,
  TableSkeletonRows,
} from './components/Loaders'
import { bookingTypeLabels, type AgentRecordPage, type AgentSummary } from './agents'
import { formatDate } from './dates'
import {
  createAgent,
  deleteAgent,
  listAgentRecords,
  listAgentSummaries,
} from './services/agents.api'

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
  style: 'currency',
  currency: 'INR',
})

function AgentsDashboardPage() {
  const [agents, setAgents] = useState<AgentSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingAgentId, setDeletingAgentId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notice, setNotice] = useState('')
  const [isAddFormOpen, setIsAddFormOpen] = useState(false)
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null)
  const [expandedRecords, setExpandedRecords] = useState<
    Record<string, AgentRecordPage>
  >({})
  const [recordLoadError, setRecordLoadError] = useState('')
  const [loadingRecordAgentId, setLoadingRecordAgentId] = useState<string | null>(
    null,
  )

  useEffect(() => {
    let isMounted = true
    listAgentSummaries()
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
    const totalRecords = agents.reduce((sum, agent) => sum + agent.totalRecords, 0)
    const totalVolume = agents.reduce((sum, agent) => sum + agent.totalVolume, 0)
    const totalDues = agents.reduce((sum, agent) => sum + agent.totalDues, 0)
    return { totalRecords, totalVolume, totalDues }
  }, [agents])

  async function toggleAgentRecords(agentId: string) {
    if (expandedAgentId === agentId) {
      setExpandedAgentId(null)
      return
    }

    setExpandedAgentId(agentId)
    setRecordLoadError('')
    if (expandedRecords[agentId]) {
      return
    }

    setLoadingRecordAgentId(agentId)
    try {
      const page = await listAgentRecords(agentId, { page: 1 })
      setExpandedRecords((current) => ({ ...current, [agentId]: page }))
    } catch (error) {
      setRecordLoadError(
        error instanceof Error ? error.message : 'Unable to load booking records.',
      )
    } finally {
      setLoadingRecordAgentId(null)
    }
  }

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
      setAgents((currentAgents) => [
        ...currentAgents,
        {
          id: newAgent.id,
          name: newAgent.name,
          phone: newAgent.phone,
          totalRecords: 0,
          totalVolume: 0,
          totalDues: 0,
          totalProfit: 0,
        },
      ])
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

  async function handleDeleteAgent(agent: AgentSummary) {
    const bookingDescription = agent.totalRecords === 1
      ? 'its 1 booking record'
      : `its ${agent.totalRecords} booking records`
    if (!window.confirm(
      `Permanently delete ${agent.name} and ${bookingDescription}? This cannot be undone.`,
    )) {
      return
    }

    setDeletingAgentId(agent.id)
    setNotice('')
    try {
      await deleteAgent(agent.id)
      setAgents((currentAgents) =>
        currentAgents.filter((currentAgent) => currentAgent.id !== agent.id),
      )
      setExpandedRecords((currentRecords) => {
        const nextRecords = { ...currentRecords }
        delete nextRecords[agent.id]
        return nextRecords
      })
      setExpandedAgentId((currentId) => currentId === agent.id ? null : currentId)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to delete this agent.')
    } finally {
      setDeletingAgentId(null)
    }
  }

  return (
    <AppShell
      isSyncing={isLoading || loadingRecordAgentId !== null}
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
                Manage agent contacts, bookings, and outstanding payments in one place.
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
              {isLoading ? (
                <SkeletonBlock className="mt-2 h-7 w-14" />
              ) : (
                <p className="mt-1 text-2xl font-bold text-[#232E32] tabular-nums">
                  {agents.length}
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-[#94B5E3]/20 p-4">
              <p className="text-xs font-medium text-[#232E32]/60">
                Recorded Booking Volume
              </p>
              {isLoading ? (
                <SkeletonBlock className="mt-2 h-7 w-28" />
              ) : (
                <p className="mt-1 text-2xl font-bold text-[#1B47DB] tabular-nums">
                  {currencyFormatter.format(summary.totalVolume)}
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-[#B26552]/12 p-4">
              <p className="text-xs font-medium text-[#232E32]/60">
                Pending Agent Dues
              </p>
              {isLoading ? (
                <SkeletonBlock className="mt-2 h-7 w-24" />
              ) : (
                <p className="mt-1 text-2xl font-bold text-[#B26552] tabular-nums">
                  {currencyFormatter.format(summary.totalDues)}
                </p>
              )}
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
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1B47DB] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1539B5] disabled:opacity-70"
              >
                {isSaving ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {isSaving ? 'Saving…' : 'Save Agent'}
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#232E32]/8 text-[11px] font-bold tracking-[0.08em] text-[#232E32]/45 uppercase">
                    <th className="pb-3 pr-4">Agent Name</th>
                    <th className="pb-3 pr-4">Phone Number</th>
                    <th className="pb-3 pr-4">Bookings</th>
                    <th className="pb-3 pr-4">Open Dues</th>
                    <th className="pb-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232E32]/6 text-sm">
                  <TableSkeletonRows
                    columns={5}
                    label="Loading agents…"
                    rows={4}
                  />
                </tbody>
              </table>
            </div>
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
                    <th className="pb-3 pr-4">Bookings</th>
                    <th className="pb-3 pr-4">Open Dues</th>
                    <th className="pb-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232E32]/6 text-sm">
                  {filteredAgents.map((agent) => {
                    const recordPage = expandedRecords[agent.id]
                    return (
                      <Fragment key={agent.id}>
                        <tr className="transition-colors hover:bg-[#EBEBEC]/35">
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              aria-expanded={expandedAgentId === agent.id}
                              aria-controls={`agent-records-${agent.id}`}
                              onClick={() => toggleAgentRecords(agent.id)}
                              className="flex items-center gap-3 text-left font-semibold text-[#232E32] hover:text-[#1B47DB]"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B47DB]/10 text-xs font-bold text-[#1B47DB]">
                                {agent.name.charAt(0).toUpperCase()}
                              </span>
                              <span>{agent.name}</span>
                              <ChevronDown
                                aria-hidden="true"
                                className={`h-4 w-4 text-[#232E32]/50 transition-transform ${
                                  expandedAgentId === agent.id ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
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
                            {agent.totalRecords}{' '}
                            {agent.totalRecords === 1 ? 'record' : 'records'}
                          </td>
                          <td className="py-3.5 pr-4 text-xs font-semibold tabular-nums">
                            {agent.totalDues > 0 ? (
                              <span className="rounded-full bg-[#B26552]/14 px-2.5 py-1 text-[#B26552]">
                                {currencyFormatter.format(agent.totalDues)}
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#1B47DB]/10 px-2.5 py-1 text-[#1B47DB]">
                                Paid
                              </span>
                            )}
                          </td>
                          <td className="py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                to={`/agents/${agent.id}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#232E32]/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#232E32] transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
                              >
                                View details
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                aria-label={`Delete ${agent.name} and all associated bookings`}
                                disabled={deletingAgentId === agent.id}
                                onClick={() => void handleDeleteAgent(agent)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#B26552]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#B26552] transition-colors hover:border-[#B26552] hover:bg-[#B26552]/5 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr id={`agent-records-${agent.id}`} hidden={expandedAgentId !== agent.id}>
                          <td colSpan={5} className="bg-[#EBEBEC]/25 px-4 py-4">
                            {loadingRecordAgentId === agent.id ? (
                              <CardListSkeleton
                                columnsClass="grid-cols-1 sm:grid-cols-2"
                                count={2}
                                label="Loading booking records…"
                              />
                            ) : recordLoadError ? (
                              <p role="alert" className="text-xs font-medium text-[#B26552]">
                                {recordLoadError}
                              </p>
                            ) : recordPage && recordPage.records.length > 0 ? (
                              <div className="grid gap-3 sm:grid-cols-2">
                                {recordPage.records.map((record) => (
                                  <article
                                    key={record.id}
                                    className="rounded-xl border border-[#232E32]/8 bg-white p-3"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div>
                                        <p className="text-xs font-bold text-[#232E32]">
                                          Reference {record.pnr}
                                        </p>
                                        <p className="mt-1 flex items-center gap-1 text-xs text-[#232E32]/70">
                                          {record.from}
                                          <ArrowRight className="h-3 w-3 text-[#1B47DB]" />
                                          {record.to}
                                        </p>
                                      </div>
                                      <span className="text-xs font-medium text-[#232E32]/60">
                                        {formatDate(record.bookingDate)}
                                      </span>
                                    </div>
                                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[#232E32]/8 pt-3 text-xs sm:grid-cols-3">
                                      <div>
                                        <dt className="text-[#232E32]/55">People</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32]">
                                          {record.passengerCount}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Booking type</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32]">
                                          {bookingTypeLabels[record.quota]}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Payment method</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32]">
                                          {record.paymentMethod}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Base cost</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32] tabular-nums">
                                          {currencyFormatter.format(record.farePrice)}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Total</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32] tabular-nums">
                                          {currencyFormatter.format(record.totalAmount)}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Received</dt>
                                        <dd className="mt-0.5 font-semibold text-[#1B47DB] tabular-nums">
                                          {currencyFormatter.format(record.paymentReceived)}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Remaining dues</dt>
                                        <dd className="mt-0.5 font-semibold text-[#B26552] tabular-nums">
                                          {currencyFormatter.format(record.remainingDues)}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Profit</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32] tabular-nums">
                                          {record.paymentReceived < record.totalAmount
                                            ? 'Pending'
                                            : currencyFormatter.format(record.profit)}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-[#232E32]/55">Payment status</dt>
                                        <dd className="mt-0.5 font-semibold text-[#232E32]">
                                          {record.paymentStatus === 'paid' ? 'Paid' : 'Remaining'}
                                        </dd>
                                      </div>
                                    </dl>
                                  </article>
                                ))}
                                {recordPage.totalRecords > recordPage.records.length && (
                                  <p className="text-xs text-[#232E32]/60 sm:col-span-2">
                                    Showing the first {recordPage.records.length} of{' '}
                                    {recordPage.totalRecords} bookings. Open the profile to
                                    browse all pages.
                                  </p>
                                )}
                              </div>
                            ) : recordPage ? (
                              <p className="text-xs text-[#232E32]/60">
                                No booking records have been added for this agent yet.
                              </p>
                            ) : (
                              <p className="text-xs text-[#232E32]/60">
                                Booking records are unavailable.
                              </p>
                            )}
                          </td>
                        </tr>
                      </Fragment>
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
            Agent contacts and booking records are saved to your account.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export default AgentsDashboardPage
