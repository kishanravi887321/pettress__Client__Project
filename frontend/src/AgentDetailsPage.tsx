import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Pencil,
  Plus,
  X,
} from 'lucide-react'
import AppShell from './components/AppShell'
import DateField from './DateField'
import { formatDate } from './dates'
import type {
  Agent,
  AgentRecord,
  JourneyQuota,
  PaymentMethod,
  PaymentStatus,
} from './agents'
import { listAgents, updateAgent } from './services/agents.api'

type RecordForm = Omit<
  AgentRecord,
  | 'id'
  | 'passengerCount'
  | 'farePrice'
  | 'totalAmount'
  | 'paymentReceived'
  | 'remainingDues'
  | 'profit'
> & {
  passengerCount: string
  farePrice: string
  totalAmount: string
  paymentReceived: string
  remainingDues: string
  profit: string
}

const paymentMethods: PaymentMethod[] = [
  'Cash',
  'UPI',
  'Bank transfer',
  'Card',
  'Other',
]
const journeyQuotas: JourneyQuota[] = [
  'Tatkal',
  'Premium Tatkal',
  'General (Opening)',
  'Counter',
  'VIP',
]
const financialFields = [
  { field: 'farePrice', label: 'Fare price' },
  { field: 'totalAmount', label: 'Total amount' },
  { field: 'paymentReceived', label: 'Payment received' },
  { field: 'remainingDues', label: 'Remaining dues' },
  { field: 'profit', label: 'Profit' },
] as const

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
  style: 'currency',
  currency: 'INR',
})

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function createEmptyRecordForm(): RecordForm {
  return {
    journeyDate: getLocalDateValue(),
    pnr: '',
    from: '',
    to: '',
    passengerCount: '1',
    quota: 'General (Opening)',
    farePrice: '0',
    totalAmount: '0',
    paymentReceived: '0',
    remainingDues: '0',
    profit: '0',
    paymentMethod: 'UPI',
    paymentStatus: 'remaining',
  }
}

function formatAmount(value: number) {
  return rupeeFormatter.format(value)
}

function getPaymentStatusLabel(status: PaymentStatus) {
  return status === 'paid' ? 'Paid' : 'Remaining'
}

function AgentDetailsPage() {
  const { agentId } = useParams()
  const [agents, setAgents] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const agent = agents.find((savedAgent) => savedAgent.id === agentId)
  const totalDues = agent?.records.reduce(
    (sum, record) => sum + record.remainingDues,
    0,
  ) ?? 0
  const [quotaFilter, setQuotaFilter] = useState<'all' | JourneyQuota>('all')
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null)
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false)
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [recordForm, setRecordForm] = useState<RecordForm>(createEmptyRecordForm)
  const [notice, setNotice] = useState('')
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

  const filteredRecords = (agent?.records ?? []).filter(
    (record) => quotaFilter === 'all' || record.quota === quotaFilter,
  )

  function closeRecordForm() {
    setIsRecordFormOpen(false)
    setEditingRecordId(null)
    setRecordForm(createEmptyRecordForm())
    setNotice('')
  }

  function openNewRecordForm() {
    setEditingRecordId(null)
    setRecordForm(createEmptyRecordForm())
    setNotice('')
    setIsRecordFormOpen(true)
  }

  function editRecord(record: AgentRecord) {
    setEditingRecordId(record.id)
    setRecordForm({
      journeyDate: record.journeyDate,
      pnr: record.pnr,
      from: record.from,
      to: record.to,
      passengerCount: String(record.passengerCount),
      quota: record.quota,
      farePrice: String(record.farePrice),
      totalAmount: String(record.totalAmount),
      paymentReceived: String(record.paymentReceived),
      remainingDues: String(record.remainingDues),
      profit: String(record.profit),
      paymentMethod: record.paymentMethod,
      paymentStatus: record.paymentStatus,
    })
    setNotice('')
    setIsRecordFormOpen(true)
  }

  function updateRecordForm<K extends keyof RecordForm>(
    field: K,
    value: RecordForm[K],
  ) {
    setRecordForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  async function handleRecordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!agent) {
      return
    }

    const passengerCount = Number(recordForm.passengerCount)
    if (!Number.isInteger(passengerCount) || passengerCount < 1) {
      setNotice('Enter a passenger count of at least one.')
      return
    }

    const financialAmounts: Pick<
      AgentRecord,
      'farePrice' | 'totalAmount' | 'paymentReceived' | 'remainingDues' | 'profit'
    > = {
      farePrice: Number(recordForm.farePrice),
      totalAmount: Number(recordForm.totalAmount),
      paymentReceived: Number(recordForm.paymentReceived),
      remainingDues: Number(recordForm.remainingDues),
      profit: Number(recordForm.profit),
    }
    if (
      Object.values(financialAmounts).some(
        (amount) => !Number.isFinite(amount) || amount < 0,
      )
    ) {
      setNotice('Enter valid amounts that are zero or greater.')
      return
    }

    const from = recordForm.from.trim()
    const to = recordForm.to.trim()
    if (from.toLocaleLowerCase() === to.toLocaleLowerCase()) {
      setNotice('Choose different departure and destination locations.')
      return
    }

    const nextRecord: AgentRecord = {
      id: editingRecordId ?? crypto.randomUUID(),
      journeyDate: recordForm.journeyDate,
      pnr: recordForm.pnr.trim(),
      from,
      to,
      passengerCount,
      quota: recordForm.quota,
      ...financialAmounts,
      paymentMethod: recordForm.paymentMethod,
      paymentStatus: recordForm.paymentStatus,
    }
    const nextRecords = editingRecordId
      ? agent.records.map((record) =>
          record.id === editingRecordId ? nextRecord : record,
        )
      : [nextRecord, ...agent.records]
    const nextAgent = { ...agent, records: nextRecords }
    setIsSaving(true)
    try {
      const savedAgent = await updateAgent(nextAgent)
      setAgents((currentAgents) =>
        currentAgents.map((currentAgent) =>
          currentAgent.id === savedAgent.id ? savedAgent : currentAgent,
        ),
      )
      closeRecordForm()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save this journey.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AppShell>
      <div className="space-y-4 lg:space-y-5">
        <Link
          to="/agents"
          className="inline-flex items-center gap-2 rounded-full border border-[#232E32]/10 bg-white px-4 py-2 text-xs font-semibold text-[#232E32] shadow-sm transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to agents
        </Link>

        {isLoading ? (
          <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-[#232E32]/60">Loading agent...</p>
          </section>
        ) : !agent && notice ? (
          <section
            aria-live="polite"
            role="alert"
            className="rounded-[24px] border border-[#B26552]/20 bg-white p-8 text-center text-sm font-medium text-[#B26552] shadow-sm"
          >
            {notice}
          </section>
        ) : agent ? (
          <>
            {/* Profile Card */}
            <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1B47DB] to-[#6997E4] text-xl font-bold text-white shadow-md">
                    {agent.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                      Agent Profile
                    </p>
                    <h1 className="text-2xl font-bold tracking-tight text-[#232E32]">
                      {agent.name}
                    </h1>
                    <p className="text-xs text-[#232E32]/60">{agent.phone}</p>
                  </div>
                </div>

                <div
                  aria-label={`Total dues ${formatAmount(totalDues)}`}
                  className="self-start rounded-2xl border border-[#B26552]/20 bg-[#B26552]/8 px-5 py-2.5 sm:self-auto"
                >
                  <p className="text-[10px] font-bold tracking-wider text-[#B26552]/75 uppercase">
                    Total dues
                  </p>
                  <p className="mt-0.5 text-base font-bold text-[#B26552] tabular-nums">
                    {formatAmount(totalDues)}
                  </p>
                </div>
              </div>
            </section>

            {/* Journey Records Card */}
            <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                    Journeys & Payments
                  </p>
                  <h2 className="text-lg font-bold text-[#232E32]">
                    Journey records
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={openNewRecordForm}
                  className="inline-flex items-center gap-2 rounded-full bg-[#232E32] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B47DB]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add record
                </button>
              </div>

              {isRecordFormOpen && (
                <form
                  onSubmit={handleRecordSubmit}
                  className="mt-5 rounded-2xl border border-[#1B47DB]/18 bg-[#EBEBEC]/35 p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#232E32]">
                      {editingRecordId
                        ? 'Update journey record'
                        : 'Add journey record'}
                    </h3>
                    <button
                      type="button"
                      onClick={closeRecordForm}
                      className="inline-flex items-center gap-1 rounded-full border border-[#232E32]/12 bg-white px-3 py-1 text-xs font-semibold text-[#232E32] hover:bg-[#EBEBEC]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <DateField
                      id="recordJourneyDate"
                      label="Journey date (DD/MM/YY)"
                      onChange={(value) => updateRecordForm('journeyDate', value)}
                      value={recordForm.journeyDate}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordPnr"
                      >
                        PNR
                      </label>
                      <input
                        autoComplete="off"
                        id="recordPnr"
                        maxLength={24}
                        onChange={(event) =>
                          updateRecordForm('pnr', event.target.value)
                        }
                        placeholder="Enter PNR"
                        required
                        value={recordForm.pnr}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordFrom"
                      >
                        From
                      </label>
                      <input
                        id="recordFrom"
                        maxLength={100}
                        onChange={(event) =>
                          updateRecordForm('from', event.target.value)
                        }
                        placeholder="Departure station"
                        required
                        value={recordForm.from}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordTo"
                      >
                        To
                      </label>
                      <input
                        id="recordTo"
                        maxLength={100}
                        onChange={(event) =>
                          updateRecordForm('to', event.target.value)
                        }
                        placeholder="Destination station"
                        required
                        value={recordForm.to}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordPassengerCount"
                      >
                        Number of passengers
                      </label>
                      <input
                        id="recordPassengerCount"
                        min="1"
                        onChange={(event) =>
                          updateRecordForm('passengerCount', event.target.value)
                        }
                        required
                        step="1"
                        type="number"
                        value={recordForm.passengerCount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordQuota"
                      >
                        Quota
                      </label>
                      <select
                        id="recordQuota"
                        onChange={(event) => {
                          const quota = journeyQuotas.find(
                            (value) => value === event.target.value,
                          )
                          if (quota) {
                            updateRecordForm('quota', quota)
                          }
                        }}
                        required
                        value={recordForm.quota}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      >
                        {journeyQuotas.map((quota) => (
                          <option key={quota} value={quota}>
                            {quota}
                          </option>
                        ))}
                      </select>
                    </div>
                    {financialFields.map(({ field, label }) => (
                      <div className="flex flex-col gap-1.5" key={field}>
                        <label
                          className="text-xs font-semibold text-[#232E32]/75"
                          htmlFor={`record-${field}`}
                        >
                          {label} (₹)
                        </label>
                        <input
                          id={`record-${field}`}
                          min="0"
                          onChange={(event) =>
                            updateRecordForm(field, event.target.value)
                          }
                          required
                          step="0.01"
                          type="number"
                          value={recordForm[field]}
                          className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                        />
                      </div>
                    ))}
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordPaymentMethod"
                      >
                        Payment method
                      </label>
                      <select
                        id="recordPaymentMethod"
                        onChange={(event) => {
                          const method = paymentMethods.find(
                            (value) => value === event.target.value,
                          )
                          if (method) {
                            updateRecordForm('paymentMethod', method)
                          }
                        }}
                        value={recordForm.paymentMethod}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      >
                        {paymentMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordPaymentStatus"
                      >
                        Payment status
                      </label>
                      <select
                        id="recordPaymentStatus"
                        onChange={(event) => {
                          const status = event.target.value
                          if (status === 'paid' || status === 'remaining') {
                            updateRecordForm('paymentStatus', status)
                          }
                        }}
                        value={recordForm.paymentStatus}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      >
                        <option value="paid">Paid</option>
                        <option value="remaining">Remaining</option>
                      </select>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#232E32]/55">
                    Enter each amount manually; values are not calculated automatically.
                  </p>
                  {notice && (
                    <p
                      aria-live="polite"
                      role="status"
                      className="mt-2 rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
                    >
                      {notice}
                    </p>
                  )}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1539B5]"
                    >
                      {isSaving
                        ? 'Saving...'
                        : editingRecordId
                          ? 'Update record'
                          : 'Save record'}
                    </button>
                  </div>
                </form>
              )}

              <div
                aria-label="Filter journey records by quota"
                className="mt-5 flex flex-wrap items-center gap-1.5"
              >
                <span className="mr-1 text-xs font-semibold text-[#232E32]/55">
                  Quota:
                </span>
                {(['all', ...journeyQuotas] as const).map((quota) => (
                  <button
                    key={quota}
                    type="button"
                    aria-pressed={quotaFilter === quota}
                    onClick={() => setQuotaFilter(quota)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      quotaFilter === quota
                        ? 'bg-[#232E32] text-white shadow-sm'
                        : 'bg-[#EBEBEC]/75 text-[#232E32]/70 hover:bg-[#EBEBEC] hover:text-[#232E32]'
                    }`}
                  >
                    {quota === 'all' ? 'All' : quota}
                  </button>
                ))}
              </div>

              {agent.records.length > 0 ? (
                filteredRecords.length > 0 ? (
                  <div className="mt-4 grid grid-cols-1 gap-2.5">
                    {filteredRecords.map((record) => {
                      const isExpanded = expandedRecordId === record.id
                      const recordDetailsId = `record-details-${record.id}`

                      return (
                        <article
                          key={record.id}
                          className="overflow-hidden rounded-2xl border border-[#232E32]/8 bg-white transition-colors hover:border-[#232E32]/15"
                        >
                          <div className="flex items-center gap-2 p-3 sm:p-4">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={recordDetailsId}
                              onClick={() =>
                                setExpandedRecordId((currentId) =>
                                  currentId === record.id ? null : record.id,
                                )
                              }
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                  <span className="text-[10px] font-bold tracking-wider text-[#232E32]/45 uppercase">
                                    PNR
                                  </span>
                                  <p className="truncate text-sm font-bold text-[#232E32]">
                                    {record.pnr}
                                  </p>
                                  <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#232E32]/75">
                                    <span className="truncate">{record.from}</span>
                                    <ArrowRight className="h-3 w-3 shrink-0 text-[#1B47DB]" />
                                    <span className="truncate">{record.to}</span>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <time
                                    dateTime={record.journeyDate}
                                    className="rounded-full bg-[#EBEBEC]/75 px-2.5 py-1 font-medium text-[#232E32]/70"
                                  >
                                    {formatDate(record.journeyDate)}
                                  </time>
                                  <span className="rounded-full bg-[#C6C3D7]/40 px-2.5 py-1 font-semibold text-[#232E32]">
                                    {record.quota}
                                  </span>
                                  <span className="font-bold text-[#232E32] tabular-nums">
                                    {formatAmount(record.totalAmount)}
                                  </span>
                                  <ChevronDown
                                    aria-hidden="true"
                                    className={`h-4 w-4 text-[#232E32]/50 transition-transform ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit PNR ${record.pnr}`}
                              onClick={() => editRecord(record)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#232E32]/12 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#232E32] hover:border-[#1B47DB] hover:text-[#1B47DB] sm:px-3"
                            >
                              <Pencil className="h-3 w-3" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                          </div>

                          <div
                            id={recordDetailsId}
                            hidden={!isExpanded}
                            className="border-t border-[#232E32]/8 bg-[#EBEBEC]/25 px-4 pb-4"
                          >
                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-full bg-white px-2.5 py-1 font-medium text-[#232E32]/70">
                                {record.passengerCount}{' '}
                                {record.passengerCount === 1
                                  ? 'passenger'
                                  : 'passengers'}
                              </span>
                              <span className="rounded-full bg-white px-2.5 py-1 font-medium text-[#232E32]/70">
                                {record.paymentMethod}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-1 font-semibold ${
                                  record.paymentStatus === 'paid'
                                    ? 'bg-[#1B47DB]/12 text-[#1B47DB]'
                                    : 'bg-[#B26552]/14 text-[#B26552]'
                                }`}
                              >
                                {getPaymentStatusLabel(record.paymentStatus)}
                              </span>
                            </div>
                            <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#232E32]/8 pt-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
                              {financialFields.map(({ field, label }) => (
                                <div key={field}>
                                  <dt className="text-[#232E32]/55">{label}</dt>
                                  <dd className="mt-0.5 font-bold text-[#232E32] tabular-nums">
                                    {formatAmount(record[field])}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-dashed border-[#232E32]/15 py-8 text-center">
                    <h3 className="text-sm font-bold text-[#232E32]">
                      No journeys for this quota
                    </h3>
                    <p className="mt-1 text-xs text-[#232E32]/60">
                      Choose another quota or select All to view every journey.
                    </p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-[#232E32]/15 py-10 text-center">
                  <h3 className="text-sm font-bold text-[#232E32]">
                    No journey records yet
                  </h3>
                  <p className="mt-1 text-xs text-[#232E32]/60">
                    Add a PNR to keep this agent’s journey and payment details together.
                  </p>
                </div>
              )}

              <p className="mt-4 text-xs text-[#232E32]/45">
                Demo PNRs are sample data. Records are saved in this browser under this agent.
              </p>
            </section>
          </>
        ) : (
          <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[#232E32]">Agent not found</h1>
            <p className="mt-1 text-sm text-[#232E32]/60">
              This agent may have been removed from your account.
            </p>
            <Link
              to="/agents"
              className="mt-4 inline-flex rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white"
            >
              Return to agents
            </Link>
          </section>
        )}
      </div>
    </AppShell>
  )
}

export default AgentDetailsPage
