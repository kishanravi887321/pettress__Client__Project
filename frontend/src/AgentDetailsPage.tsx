import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  CircleCheck,
  ChevronDown,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import AppShell from './components/AppShell'
import {
  AgentProfileSkeleton,
  CardListSkeleton,
  Spinner,
} from './components/Loaders'
import DateField from './DateField'
import { formatDate } from './dates'
import {
  bookingTypeLabels,
  type AgentRecord,
  type AgentSummary,
  type JourneyQuota,
  type NewAgentRecord,
  type PaymentMethod,
} from './agents'
import {
  createAgentRecord,
  deleteAgentRecord,
  getAgentSummary,
  listAgentRecords,
  updateAgentRecord,
} from './services/agents.api'
import { calculateJourneyFinancials } from './services/calculations'

type RecordForm = Omit<
  AgentRecord,
  | 'id'
  | 'passengerCount'
  | 'farePrice'
  | 'totalAmount'
  | 'paymentReceived'
  | 'remainingDues'
  | 'profit'
  | 'paymentStatus'
> & {
  passengerCount: string
  farePrice: string
  totalAmount: string
  paymentReceived: string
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
const financialInputFields = [
  { field: 'farePrice', label: 'Base cost' },
  { field: 'totalAmount', label: 'Total amount' },
  { field: 'paymentReceived', label: 'Payment received' },
] as const
const calculatedFinancialFields = [
  { field: 'remainingDues', label: 'Remaining dues' },
  { field: 'profit', label: 'Profit' },
] as const
const recordFinancialFields = [
  ...financialInputFields,
  ...calculatedFinancialFields,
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
    bookingDate: getLocalDateValue(),
    pnr: '',
    from: '',
    to: '',
    passengerCount: '1',
    quota: 'General (Opening)',
    farePrice: '0',
    totalAmount: '0',
    paymentReceived: '0',
    paymentMethod: 'UPI',
  }
}

function formatAmount(value: number) {
  return rupeeFormatter.format(value)
}

function getPaymentStatusLabel(status: AgentRecord['paymentStatus']) {
  return status === 'paid' ? 'Paid' : 'Remaining'
}

function AgentDetailsPage() {
  const { agentId } = useParams()
  const [savedAgent, setSavedAgent] = useState<AgentSummary | null>(null)
  const [records, setRecords] = useState<AgentRecord[]>([])
  const [loadedAgentId, setLoadedAgentId] = useState<string | null>(null)
  const [loadedRecordsKey, setLoadedRecordsKey] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null)
  const [recordPage, setRecordPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [totalFilteredRecords, setTotalFilteredRecords] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [quotaFilter, setQuotaFilter] = useState<'all' | JourneyQuota>('all')
  const agent = savedAgent?.id === agentId ? savedAgent : null
  const isLoading = Boolean(agentId) && loadedAgentId !== agentId
  const recordsQueryKey = `${agentId ?? ''}:${recordPage}:${quotaFilter}`
  const isRecordsLoading = Boolean(agentId) && loadedRecordsKey !== recordsQueryKey
  const totalDues = agent?.totalDues ?? 0
  const totalProfit = agent?.totalProfit ?? 0
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null)
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false)
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [recordForm, setRecordForm] = useState<RecordForm>(createEmptyRecordForm)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    let isMounted = true
    if (!agentId) {
      return
    }

    getAgentSummary(agentId)
      .then((loadedAgent) => {
        if (isMounted) {
          setSavedAgent(loadedAgent)
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setNotice(error instanceof Error ? error.message : 'Unable to load agent.')
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadedAgentId(agentId)
        }
      })

    return () => {
      isMounted = false
    }
  }, [agentId])

  useEffect(() => {
    let isMounted = true
    if (!agentId) {
      return
    }

    const queryKey = `${agentId}:${recordPage}:${quotaFilter}`
    listAgentRecords(agentId, { page: recordPage, quota: quotaFilter })
      .then((result) => {
        if (isMounted) {
          setRecords(result.records)
          setPageSize(result.pageSize)
          setTotalFilteredRecords(result.totalRecords)
          setTotalPages(result.totalPages)
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setNotice(
            error instanceof Error ? error.message : 'Unable to load booking records.',
          )
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadedRecordsKey(queryKey)
        }
      })

    return () => {
      isMounted = false
    }
  }, [agentId, quotaFilter, recordPage])

  const financialCalculations = calculateJourneyFinancials({
    farePrice: Number(recordForm.farePrice),
    totalAmount: Number(recordForm.totalAmount),
    paymentReceived: Number(recordForm.paymentReceived),
  })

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
      bookingDate: record.bookingDate,
      pnr: record.pnr,
      from: record.from,
      to: record.to,
      passengerCount: String(record.passengerCount),
      quota: record.quota,
      farePrice: String(record.farePrice),
      totalAmount: String(record.totalAmount),
      paymentReceived: String(record.paymentReceived),
      paymentMethod: record.paymentMethod,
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
      setNotice('Number of people must be at least one.')
      return
    }

    const financialAmounts: Pick<
      AgentRecord,
      'farePrice' | 'totalAmount' | 'paymentReceived'
    > = {
      farePrice: Number(recordForm.farePrice),
      totalAmount: Number(recordForm.totalAmount),
      paymentReceived: Number(recordForm.paymentReceived),
    }
    if (
      Object.values(financialAmounts).some(
        (amount) => !Number.isFinite(amount) || amount < 0,
      )
    ) {
      setNotice('Enter valid amounts that are zero or greater.')
      return
    }
    if (financialAmounts.farePrice > financialAmounts.totalAmount) {
      setNotice('Base cost cannot exceed total amount.')
      return
    }
    if (financialAmounts.paymentReceived > financialAmounts.totalAmount) {
      setNotice('Payment received cannot exceed total amount.')
      return
    }
    const calculatedAmounts = calculateJourneyFinancials(financialAmounts)

    const from = recordForm.from.trim()
    const to = recordForm.to.trim()
    if (from.toLocaleLowerCase() === to.toLocaleLowerCase()) {
      setNotice('Choose different departure and destination locations.')
      return
    }

    const recordValues: NewAgentRecord = {
      bookingDate: recordForm.bookingDate,
      pnr: recordForm.pnr.trim(),
      from,
      to,
      passengerCount,
      quota: recordForm.quota,
      ...financialAmounts,
      ...calculatedAmounts,
      paymentMethod: recordForm.paymentMethod,
    }
    setIsSaving(true)
    try {
      if (editingRecordId) {
        await updateAgentRecord(agent.id, editingRecordId, {
          id: editingRecordId,
          ...recordValues,
        })
      } else {
        await createAgentRecord(agent.id, recordValues)
      }

      const targetPage = editingRecordId ? recordPage : 1
      const [updatedAgent, updatedPage] = await Promise.all([
        getAgentSummary(agent.id),
        listAgentRecords(agent.id, { page: targetPage, quota: quotaFilter }),
      ])
      setSavedAgent(updatedAgent)
      setLoadedAgentId(agent.id)
      setRecords(updatedPage.records)
      setPageSize(updatedPage.pageSize)
      setTotalFilteredRecords(updatedPage.totalRecords)
      setTotalPages(updatedPage.totalPages)
      setRecordPage(targetPage)
      setLoadedRecordsKey(`${agent.id}:${targetPage}:${quotaFilter}`)
      closeRecordForm()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save this booking.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteRecord(record: AgentRecord) {
    if (!agent) {
      return
    }
    if (!window.confirm(
      `Permanently delete booking reference ${record.pnr}? This cannot be undone.`,
    )) {
      return
    }

    setDeletingRecordId(record.id)
    setNotice('')
    let deletionCompleted = false
    try {
      await deleteAgentRecord(agent.id, record.id)
      deletionCompleted = true
      const targetPage = records.length === 1 && recordPage > 1
        ? recordPage - 1
        : recordPage
      setRecords((currentRecords) =>
        currentRecords.filter((currentRecord) => currentRecord.id !== record.id),
      )
      setTotalFilteredRecords((count) => Math.max(0, count - 1))
      setRecordPage(targetPage)

      const [updatedAgent, updatedPage] = await Promise.all([
        getAgentSummary(agent.id),
        listAgentRecords(agent.id, { page: targetPage, quota: quotaFilter }),
      ])
      setSavedAgent(updatedAgent)
      setLoadedAgentId(agent.id)
      setRecords(updatedPage.records)
      setPageSize(updatedPage.pageSize)
      setTotalFilteredRecords(updatedPage.totalRecords)
      setTotalPages(updatedPage.totalPages)
      setLoadedRecordsKey(`${agent.id}:${targetPage}:${quotaFilter}`)
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'Unable to delete this booking.'
      setNotice(
        deletionCompleted
          ? `Booking deleted, but refreshed data could not be loaded: ${message}`
          : message,
      )
    } finally {
      setDeletingRecordId(null)
    }
  }

  return (
    <AppShell isSyncing={isLoading || isRecordsLoading}>
      <div className="space-y-4 lg:space-y-5">
        <Link
          to="/agents"
          className="inline-flex items-center gap-2 rounded-full border border-[#232E32]/10 bg-white px-4 py-2 text-xs font-semibold text-[#232E32] shadow-sm transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to agents
        </Link>

        {isLoading ? (
          <AgentProfileSkeleton />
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

                <div className="flex flex-wrap gap-3 self-start sm:self-auto">
                  <div
                    aria-label={`Total profit ${formatAmount(totalProfit)}`}
                    className="rounded-2xl border border-[#1B47DB]/20 bg-[#1B47DB]/8 px-5 py-2.5"
                  >
                    <p className="text-[10px] font-bold tracking-wider text-[#1B47DB]/75 uppercase">
                      Total profit
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#1B47DB] tabular-nums">
                      {formatAmount(totalProfit)}
                    </p>
                  </div>
                  <div
                    aria-label={`Total dues ${formatAmount(totalDues)}`}
                    className="rounded-2xl border border-[#B26552]/20 bg-[#B26552]/8 px-5 py-2.5"
                  >
                    <p className="text-[10px] font-bold tracking-wider text-[#B26552]/75 uppercase">
                      Total dues
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#B26552] tabular-nums">
                      {formatAmount(totalDues)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Booking Records Card */}
            <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                    Bookings & Payments
                  </p>
                  <h2 className="text-lg font-bold text-[#232E32]">
                    Booking records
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
                        ? 'Update booking record'
                        : 'Add booking record'}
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
                      id="recordBookingDate"
                      label="Booking date (DD/MM/YY)"
                      onChange={(value) => updateRecordForm('bookingDate', value)}
                      value={recordForm.bookingDate}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="recordPnr"
                      >
                        Reference number
                      </label>
                      <input
                        autoComplete="off"
                        id="recordPnr"
                        maxLength={24}
                        onChange={(event) =>
                          updateRecordForm('pnr', event.target.value)
                        }
                        placeholder="Enter booking reference"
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
                        Origin
                      </label>
                      <input
                        id="recordFrom"
                        maxLength={100}
                        onChange={(event) =>
                          updateRecordForm('from', event.target.value)
                        }
                        placeholder="Enter origin"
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
                        Destination
                      </label>
                      <input
                        id="recordTo"
                        maxLength={100}
                        onChange={(event) =>
                          updateRecordForm('to', event.target.value)
                        }
                        placeholder="Enter destination"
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
                        Number of people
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
                        Booking type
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
                        {journeyQuotas
                          .filter(
                            (quota) =>
                              quota !== 'Premium Tatkal'
                              || (editingRecordId !== null
                                && recordForm.quota === quota),
                          )
                          .map((quota) => (
                          <option key={quota} value={quota}>
                            {bookingTypeLabels[quota]}
                          </option>
                          ))}
                      </select>
                    </div>
                    {financialInputFields.map(({ field, label }) => (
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
                    {calculatedFinancialFields.map(({ field, label }) => {
                      const amount = financialCalculations[field]
                      return (
                        <div className="flex flex-col gap-1.5" key={field}>
                          <label
                            className="text-xs font-semibold text-[#232E32]/75"
                            htmlFor={`record-${field}`}
                          >
                            {label} (₹)
                          </label>
                          <input
                            id={`record-${field}`}
                            readOnly
                            type="text"
                            value={
                              field === 'profit'
                                && Number(recordForm.paymentReceived)
                                  < Number(recordForm.totalAmount)
                                ? 'Pending'
                                : Number.isFinite(amount)
                                  ? String(amount)
                                  : ''
                            }
                            className="h-10 rounded-xl border border-[#232E32]/12 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]"
                          />
                        </div>
                      )
                    })}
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
                      <input
                        id="recordPaymentStatus"
                        readOnly
                        value={getPaymentStatusLabel(financialCalculations.paymentStatus)}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]"
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#232E32]/55">
                    Remaining dues and profit are calculated automatically. Base cost
                    and payment received cannot exceed the total amount.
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
                      className="inline-flex items-center gap-2 rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1539B5] disabled:opacity-70"
                    >
                      {isSaving && <Spinner className="h-3.5 w-3.5" />}
                      {isSaving
                        ? 'Saving…'
                        : editingRecordId
                          ? 'Update record'
                          : 'Save record'}
                    </button>
                  </div>
                </form>
              )}

              <div
                aria-label="Filter booking records by type"
                className="mt-5 flex flex-wrap items-center gap-1.5"
              >
                <span className="mr-1 text-xs font-semibold text-[#232E32]/55">
                  Booking type:
                </span>
                {(['all', ...journeyQuotas] as const).map((quota) => (
                  <button
                    key={quota}
                    type="button"
                    aria-pressed={quotaFilter === quota}
                    onClick={() => {
                      setQuotaFilter(quota)
                      setRecordPage(1)
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      quotaFilter === quota
                        ? 'bg-[#232E32] text-white shadow-sm'
                        : 'bg-[#EBEBEC]/75 text-[#232E32]/70 hover:bg-[#EBEBEC] hover:text-[#232E32]'
                    }`}
                  >
                    {quota === 'all' ? 'All' : bookingTypeLabels[quota]}
                  </button>
                ))}
              </div>

              {isRecordsLoading ? (
                <CardListSkeleton
                  columnsClass="grid-cols-1"
                  count={3}
                  label="Loading booking records…"
                />
              ) : agent.totalRecords > 0 ? (
                totalFilteredRecords > 0 ? (
                  <div className="mt-4 grid grid-cols-1 gap-2.5">
                    {records.map((record) => {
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
                                    Reference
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
                                    dateTime={record.bookingDate}
                                    className="rounded-full bg-[#EBEBEC]/75 px-2.5 py-1 font-medium text-[#232E32]/70"
                                  >
                                    {formatDate(record.bookingDate)}
                                  </time>
                                  <span className="rounded-full bg-[#C6C3D7]/40 px-2.5 py-1 font-semibold text-[#232E32]">
                                    {bookingTypeLabels[record.quota]}
                                  </span>
                                  <span className="font-bold text-[#232E32] tabular-nums">
                                    {formatAmount(record.totalAmount)}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                                      record.remainingDues > 0
                                        ? 'bg-[#B26552]/10 text-[#A6503A]'
                                        : 'bg-[#1B47DB]/10 text-[#1B47DB]'
                                    }`}
                                  >
                                    {record.remainingDues > 0 ? (
                                      <CircleAlert aria-hidden="true" className="h-3 w-3" />
                                    ) : (
                                      <CircleCheck aria-hidden="true" className="h-3 w-3" />
                                    )}
                                    {record.remainingDues > 0 ? 'Dues' : 'Cleared'}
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
                              aria-label={`Edit booking reference ${record.pnr}`}
                              onClick={() => editRecord(record)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#232E32]/12 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#232E32] hover:border-[#1B47DB] hover:text-[#1B47DB] sm:px-3"
                            >
                              <Pencil className="h-3 w-3" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete booking reference ${record.pnr}`}
                              disabled={deletingRecordId === record.id}
                              onClick={() => void handleDeleteRecord(record)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B26552]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#B26552] hover:border-[#B26552] hover:bg-[#B26552]/5 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                            >
                              <Trash2 aria-hidden="true" className="h-3 w-3" />
                              <span className="hidden sm:inline">Delete</span>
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
                                  ? 'person'
                                  : 'people'}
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
                              {recordFinancialFields.map(({ field, label }) => (
                                <div key={field}>
                                  <dt className="text-[#232E32]/55">{label}</dt>
                                  <dd className="mt-0.5 font-bold text-[#232E32] tabular-nums">
                                    {field === 'profit'
                                      && record.paymentReceived < record.totalAmount
                                      ? 'Pending'
                                      : formatAmount(record[field])}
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
                      No bookings for this type
                    </h3>
                    <p className="mt-1 text-xs text-[#232E32]/60">
                      Choose another booking type or select All to view every booking.
                    </p>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-[#232E32]/15 py-10 text-center">
                  <h3 className="text-sm font-bold text-[#232E32]">
                    No booking records yet
                  </h3>
                  <p className="mt-1 text-xs text-[#232E32]/60">
                    Add a booking reference to keep booking and payment details together.
                  </p>
                </div>
              )}

              {totalFilteredRecords > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#232E32]/8 pt-3">
                  <p className="text-xs text-[#232E32]/55">
                    Showing {(recordPage - 1) * pageSize + 1}–
                    {Math.min(recordPage * pageSize, totalFilteredRecords)} of{' '}
                    {totalFilteredRecords} bookings
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={recordPage <= 1 || isRecordsLoading}
                      onClick={() => setRecordPage((page) => page - 1)}
                      className="rounded-full border border-[#232E32]/12 px-3 py-1.5 text-xs font-semibold text-[#232E32] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-xs font-medium text-[#232E32]/60">
                      Page {recordPage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={recordPage >= totalPages || isRecordsLoading}
                      onClick={() => setRecordPage((page) => page + 1)}
                      className="rounded-full border border-[#232E32]/12 px-3 py-1.5 text-xs font-semibold text-[#232E32] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}

              <p className="mt-4 text-xs text-[#232E32]/45">
                Booking records are saved to your account.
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
