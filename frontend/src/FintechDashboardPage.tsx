import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  TrendingUp,
  X,
} from 'lucide-react'
import AppShell from './components/AppShell'
import { SkeletonBlock, Spinner, TableSkeletonRows } from './components/Loaders'
import DateField from './DateField'
import type { Agent } from './agents'
import type { ExpenseEntry } from './expenses'
import { listAgents } from './services/agents.api'
import {
  buildCombinedTransactions,
  formatCurrency,
  type ChannelFilter,
  type FintechTransaction,
  type TimeframeKey,
  type TransactionStatus,
} from './data/fintechData'
import { formatDate } from './dates'
import type { NewSaleEntry, SaleCategory, SaleEntry } from './sales'
import {
  createSale,
  getExpensesSummary,
  getSalesSummary,
  listExpenses,
  listSales,
  type CommerceSummary,
} from './services/commerce.api'
import { calculateCommerceFinancials } from './services/commerceCalculations'

const categoryLabels: Record<Exclude<ChannelFilter, 'all'>, string> = {
  rail: 'Bookings',
  software: 'Software',
  vps: 'VPS Cloud',
  ip: 'IP Network',
}

const categoryBadgeStyles: Record<Exclude<ChannelFilter, 'all'>, string> = {
  rail: 'bg-[#1B47DB]/10 text-[#1B47DB]',
  software: 'bg-[#6997E4]/16 text-[#1B47DB]',
  vps: 'bg-[#C6C3D7]/35 text-[#232E32]',
  ip: 'bg-[#94B5E3]/28 text-[#232E32]',
}

const statusBadgeStyles: Record<TransactionStatus, string> = {
  paid: 'bg-[#1B47DB]/10 text-[#1B47DB]',
  remaining: 'bg-[#B26552]/14 text-[#B26552]',
}

const statusLabels: Record<TransactionStatus, string> = {
  paid: 'Paid',
  remaining: 'Due',
}

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function getTimeframeStartDate(timeframe: TimeframeKey) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)

  if (timeframe === '7D') {
    date.setDate(date.getDate() - 6)
  } else if (timeframe === '30D') {
    date.setDate(date.getDate() - 29)
  } else if (timeframe === '90D') {
    date.setDate(date.getDate() - 89)
  } else {
    date.setFullYear(date.getFullYear() - 1)
  }

  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

type DashboardDateRange = {
  startDate: string
  endDate: string
}

const emptyCommerceSummary: CommerceSummary = {
  totalRecords: 0,
  totalAmount: 0,
  totalCostAmount: 0,
  paidAmount: 0,
  totalDues: 0,
  dueRecords: 0,
  totalProfit: 0,
}

async function loadCommerceSummaries(
  dateRange: DashboardDateRange,
  channel: ChannelFilter,
) {
  if (channel === 'rail') {
    return {
      sales: emptyCommerceSummary,
      expenses: emptyCommerceSummary,
      error: '',
    }
  }

  const category =
    channel === 'software' || channel === 'vps' || channel === 'ip'
      ? channel
      : undefined
  const options = {
    ...dateRange,
    ...(category ? { category } : {}),
  }
  const [salesResult, expensesResult] = await Promise.allSettled([
    getSalesSummary(options),
    getExpensesSummary(options),
  ])
  const errors: string[] = []

  if (salesResult.status === 'rejected') {
    errors.push(
      salesResult.reason instanceof Error
        ? salesResult.reason.message
        : 'Unable to load sales summary.',
    )
  }
  if (expensesResult.status === 'rejected') {
    errors.push(
      expensesResult.reason instanceof Error
        ? expensesResult.reason.message
        : 'Unable to load expense summary.',
    )
  }

  return {
    sales: salesResult.status === 'fulfilled' ? salesResult.value : emptyCommerceSummary,
    expenses: expensesResult.status === 'fulfilled' ? expensesResult.value : emptyCommerceSummary,
    error: errors.join(' '),
  }
}

function FintechDashboardPage() {
  const [searchParams] = useSearchParams()
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30D')
  const [customDateRange, setCustomDateRange] = useState<DashboardDateRange | null>(null)
  const [isCustomRangeOpen, setIsCustomRangeOpen] = useState(false)
  const [draftStartDate, setDraftStartDate] = useState(() => getTimeframeStartDate('30D'))
  const [draftEndDate, setDraftEndDate] = useState(getLocalDateValue)
  const [dateRangeError, setDateRangeError] = useState('')
  const [channel, setChannel] = useState<ChannelFilter>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatus>('all')
  const [methodFilter, setMethodFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '')
  const [sortField, setSortField] = useState<'date' | 'amount'>('date')
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedTxn, setSelectedTxn] = useState<FintechTransaction | null>(null)
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const [agents, setAgents] = useState<Agent[]>([])
  const [sales, setSales] = useState<SaleEntry[]>([])
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([])
  const [salesSummary, setSalesSummary] = useState(emptyCommerceSummary)
  const [expensesSummary, setExpensesSummary] = useState(emptyCommerceSummary)
  const [agentLoadError, setAgentLoadError] = useState('')
  const [salesLoadError, setSalesLoadError] = useState('')
  const [expensesLoadError, setExpensesLoadError] = useState('')
  const [commerceSummaryLoadError, setCommerceSummaryLoadError] = useState('')
  const [isLiveDataLoading, setIsLiveDataLoading] = useState(true)
  const [isCommerceSummaryLoading, setIsCommerceSummaryLoading] = useState(true)
  const [isQuickSaving, setIsQuickSaving] = useState(false)

  // Quick Entry modal state
  const [entryCategory, setEntryCategory] = useState<SaleCategory>('software')
  const [entryCustomer, setEntryCustomer] = useState('')
  const [entryPhone, setEntryPhone] = useState('')
  const [entryItemName, setEntryItemName] = useState('')
  const [entryActualAmount, setEntryActualAmount] = useState('')
  const [entryCostAmount, setEntryCostAmount] = useState('')
  const [entryPaid, setEntryPaid] = useState('')
  const [entryNotice, setEntryNotice] = useState('')

  const activeStartDate =
    customDateRange?.startDate ?? getTimeframeStartDate(timeframe)
  const activeEndDate = customDateRange?.endDate ?? getLocalDateValue()

  useEffect(() => {
    let isMounted = true
    async function loadLiveData() {
      const [agentsResult, salesResult, expensesResult] = await Promise.allSettled([
        listAgents(),
        listSales(),
        listExpenses(),
      ])

      if (!isMounted) return

      if (agentsResult.status === 'fulfilled') {
        setAgents(agentsResult.value)
      } else {
        setAgentLoadError(
          agentsResult.reason instanceof Error
            ? agentsResult.reason.message
            : 'Unable to load agent records.',
        )
      }

      if (salesResult.status === 'fulfilled') {
        setSales(salesResult.value)
      } else {
        setSalesLoadError(
          salesResult.reason instanceof Error
            ? salesResult.reason.message
            : 'Unable to load sales.',
        )
      }

      if (expensesResult.status === 'fulfilled') {
        setExpenses(expensesResult.value)
      } else {
        setExpensesLoadError(
          expensesResult.reason instanceof Error
            ? expensesResult.reason.message
            : 'Unable to load expenses.',
        )
      }
      setIsLiveDataLoading(false)
    }

    void loadLiveData()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    void loadCommerceSummaries(
      { startDate: activeStartDate, endDate: activeEndDate },
      channel,
    ).then((summary) => {
      if (!isMounted) return
      setSalesSummary(summary.sales)
      setExpensesSummary(summary.expenses)
      setCommerceSummaryLoadError(summary.error)
      setIsCommerceSummaryLoading(false)
    })

    return () => {
      isMounted = false
    }
  }, [activeStartDate, activeEndDate, channel])

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  const allTransactions = useMemo(() => {
    return buildCombinedTransactions(agents, sales, expenses)
  }, [agents, sales, expenses])

  const periodTransactions = useMemo(() => {
    return allTransactions.filter((transaction) =>
      transaction.date >= activeStartDate
      && transaction.date <= activeEndDate
      && (channel === 'all' || transaction.category === channel),
    )
  }, [allTransactions, activeStartDate, activeEndDate, channel])

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const transactionsForStatus = statusFilter === 'remaining'
      ? allTransactions.filter((transaction) =>
        channel === 'all' || transaction.category === channel,
      )
      : periodTransactions
    return transactionsForStatus
      .filter((txn) => {
        if (statusFilter !== 'all' && txn.status !== statusFilter) return false
        if (methodFilter !== 'all' && txn.method !== methodFilter) return false
        if (q) {
          const hay =
            `${txn.reference} ${txn.counterparty} ${txn.subtitle} ${txn.category} ${txn.method}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const cmp =
          sortField === 'date'
            ? a.date.localeCompare(b.date)
            : a.amount - b.amount
        return sortDir === 'desc' ? -cmp : cmp
      })
  }, [
    periodTransactions,
    allTransactions,
    channel,
    statusFilter,
    methodFilter,
    searchQuery,
    sortField,
    sortDir,
  ])

  const pageSize = 8
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedTransactions = filteredTransactions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  )

  const kpiSummary = useMemo(() => {
    const railTransactions = periodTransactions
      .filter((transaction) => transaction.category === 'rail')
    const outstandingTransactions = allTransactions.filter((transaction) =>
      (channel === 'all' || transaction.category === channel)
      && transaction.dues > 0,
    )
    const railRevenue = railTransactions
      .filter((transaction) => transaction.type === 'inflow')
      .reduce((sum, transaction) => sum + transaction.amount, 0)
    const paidRailProfit = railTransactions
      .reduce((sum, transaction) => sum + (transaction.profit ?? 0), 0)
    const grossRevenue = railRevenue + salesSummary.totalCostAmount
    const totalExpenses = expensesSummary.totalAmount
    const totalSales = salesSummary.totalAmount
    const netProfit = paidRailProfit + salesSummary.totalProfit - totalExpenses
    const pendingDues = outstandingTransactions
      .reduce((sum, transaction) => sum + transaction.dues, 0)

    return {
      grossRevenue,
      netProfit,
      pendingDues,
      totalExpenses,
      totalSales,
      dueCount: outstandingTransactions.length,
    }
  }, [periodTransactions, allTransactions, channel, salesSummary, expensesSummary])

  const isFinancialSummaryLoading = isLiveDataLoading || isCommerceSummaryLoading
  const quickSaleFinancials = calculateCommerceFinancials(
    Number(entryActualAmount),
    Number(entryPaid || 0),
    entryCostAmount === '' ? null : Number(entryCostAmount),
  )
  const timeframeRangeLabel =
    `${formatDate(activeStartDate)} – ${formatDate(activeEndDate)}`

  function openCustomDateRange() {
    setDraftStartDate(activeStartDate)
    setDraftEndDate(activeEndDate)
    setDateRangeError('')
    setIsCustomRangeOpen(true)
  }

  function applyCustomDateRange() {
    if (!draftStartDate || !draftEndDate) {
      setDateRangeError('Choose both a start date and an end date.')
      return
    }
    if (draftStartDate > draftEndDate) {
      setDateRangeError('Start date must be on or before the end date.')
      return
    }

    const hasRangeChanged =
      draftStartDate !== activeStartDate || draftEndDate !== activeEndDate
    setCustomDateRange({ startDate: draftStartDate, endDate: draftEndDate })
    setIsCustomRangeOpen(false)
    setDateRangeError('')
    setCurrentPage(1)
    setCommerceSummaryLoadError('')
    if (hasRangeChanged) setIsCommerceSummaryLoading(true)
  }

  function toggleSort(field: 'date' | 'amount') {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  async function handleQuickSaleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = entryCustomer.trim()
    const trimmedPhone = entryPhone.trim()
    const trimmedItem = entryItemName.trim()
    const actualAmount = Number(entryActualAmount)
    const costAmount = Number(entryCostAmount)
    const paidNum = Number(entryPaid || 0)

    if (!trimmedName || trimmedPhone.replace(/\D/g, '').length < 7) {
      setEntryNotice('Enter a valid customer name and phone number (7+ digits).')
      return
    }
    if (!trimmedItem) {
      setEntryNotice('Enter a product or series name.')
      return
    }
    if (!Number.isFinite(actualAmount) || actualAmount <= 0) {
      setEntryNotice('Enter an actual amount greater than zero.')
      return
    }
    if (
      entryCostAmount.trim() === ''
      || !Number.isFinite(costAmount)
      || costAmount < 0
    ) {
      setEntryNotice('Enter a valid cost amount of zero or greater.')
      return
    }
    if (!Number.isFinite(paidNum) || paidNum < 0) {
      setEntryNotice('Enter a valid paid amount.')
      return
    }
    const dateStr = getLocalDateValue()
    const nextEntry: NewSaleEntry =
      entryCategory === 'software'
        ? {
          category: 'software' as const,
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          name: trimmedItem,
          date: dateStr,
          actualAmount,
          costAmount,
          paidAmount: paidNum,
        }
        : {
          category: entryCategory,
          customerName: trimmedName,
          customerPhone: trimmedPhone,
          series: trimmedItem,
          date: dateStr,
          actualAmount,
          costAmount,
          paidAmount: paidNum,
        }

    setIsQuickSaving(true)
    try {
      const savedSale = await createSale(nextEntry)
      setSales((currentSales) => [savedSale, ...currentSales])
      if (
        savedSale.date >= activeStartDate
        && savedSale.date <= activeEndDate
        && (channel === 'all' || savedSale.category === channel)
      ) {
        setSalesSummary((current) => ({
          ...current,
          totalRecords: current.totalRecords + 1,
          totalAmount: current.totalAmount + savedSale.actualAmount,
          totalCostAmount: current.totalCostAmount + (savedSale.costAmount ?? 0),
          paidAmount: current.paidAmount + savedSale.paidAmount,
          totalDues: current.totalDues + savedSale.dues,
          dueRecords: current.dueRecords + (savedSale.dues > 0 ? 1 : 0),
          totalProfit: current.totalProfit + (savedSale.profit ?? 0),
        }))
      }
      setCommerceSummaryLoadError('')
      setEntryCustomer('')
      setEntryPhone('')
      setEntryItemName('')
      setEntryActualAmount('')
      setEntryCostAmount('')
      setEntryPaid('')
      setEntryNotice('')
      setIsQuickAddOpen(false)
      void loadCommerceSummaries(
        { startDate: activeStartDate, endDate: activeEndDate },
        channel,
      ).then((summary) => {
        setSalesSummary(summary.sales)
        setExpensesSummary(summary.expenses)
        setCommerceSummaryLoadError(summary.error)
      }).catch((error: unknown) => {
        setCommerceSummaryLoadError(
          error instanceof Error
            ? `Sale saved, but its summary could not be refreshed: ${error.message}`
            : 'Sale saved, but its summary could not be refreshed.',
        )
      })
    } catch (error) {
      setEntryNotice(error instanceof Error ? error.message : 'Unable to save this sale.')
    } finally {
      setIsQuickSaving(false)
    }
  }

  return (
    <AppShell
      isSyncing={isFinancialSummaryLoading}
      onSearchChange={handleSearchChange}
      searchPlaceholder="Search booking references, invoices, agents, or methods..."
      searchQuery={searchQuery}
    >
      <div className="space-y-4 lg:space-y-5">
        {/* Page Header + Filter Toolbar */}
        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#1B47DB]" />
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/50 uppercase">
                  Booking & Business Operations
                </p>
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-[28px]">
                Business Operations Dashboard
              </h1>
              <p className="mt-1 text-sm text-[#232E32]/60">
                Manage bookings, agents, product sales, expenses, and payment dues in one place.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEntryNotice('')
                  setIsQuickAddOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#1B47DB] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-6px_rgba(27,71,219,0.45)] transition-all hover:bg-[#1539B5]"
              >
                <Plus className="h-4 w-4" />
                Quick Entry
              </button>
            </div>
          </div>

          {[agentLoadError, salesLoadError, expensesLoadError, commerceSummaryLoadError]
            .filter(Boolean)
            .map((error) => (
              <p
                key={error}
                aria-live="polite"
                role="alert"
                className="mt-3 rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
              >
                {error}
              </p>
            ))}

          {/* Interactive Filters Strip */}
          <div className="mt-5 flex flex-col gap-3 border-t border-[#232E32]/8 pt-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#232E32]/50">
                <Filter className="h-3.5 w-3.5" />
                Channel:
              </span>
              {(
                [
                  { id: 'all', label: 'All Channels' },
                  { id: 'rail', label: 'Bookings' },
                  { id: 'software', label: 'Software' },
                  { id: 'vps', label: 'VPS Cloud' },
                  { id: 'ip', label: 'IP Network' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== channel) setIsCommerceSummaryLoading(true)
                    setChannel(item.id)
                    setCurrentPage(1)
                    setCommerceSummaryLoadError('')
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${channel === item.id
                      ? 'bg-[#232E32] text-white shadow-sm'
                      : 'bg-[#EBEBEC]/75 text-[#232E32]/70 hover:bg-[#EBEBEC] hover:text-[#232E32]'
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-full bg-[#EBEBEC]/75 p-1 self-start md:self-auto">
              {(['7D', '30D', '90D', '12M'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    const nextStartDate = getTimeframeStartDate(tf)
                    const nextEndDate = getLocalDateValue()
                    if (
                      nextStartDate !== activeStartDate
                      || nextEndDate !== activeEndDate
                    ) {
                      setIsCommerceSummaryLoading(true)
                    }
                    setTimeframe(tf)
                    setCustomDateRange(null)
                    setIsCustomRangeOpen(false)
                    setDateRangeError('')
                    setCurrentPage(1)
                    setCommerceSummaryLoadError('')
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${timeframe === tf
                      ? 'bg-white text-[#1B47DB] shadow-sm'
                      : 'text-[#232E32]/65 hover:text-[#232E32]'
                    }`}
                >
                  {tf}
                </button>
              ))}
              <button
                type="button"
                onClick={openCustomDateRange}
                aria-pressed={customDateRange !== null || isCustomRangeOpen}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${customDateRange !== null || isCustomRangeOpen
                    ? 'bg-white text-[#1B47DB] shadow-sm'
                    : 'text-[#232E32]/65 hover:text-[#232E32]'
                  }`}
              >
                Custom
              </button>
            </div>
          </div>
          {isCustomRangeOpen && (
            <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#232E32]/8 bg-[#EBEBEC]/35 p-3 sm:flex-row sm:items-end">
              <DateField
                id="dashboard-start-date"
                label="Start date"
                value={draftStartDate}
                onChange={(value) => {
                  setDraftStartDate(value)
                  setDateRangeError('')
                }}
              />
              <DateField
                id="dashboard-end-date"
                label="End date"
                value={draftEndDate}
                onChange={(value) => {
                  setDraftEndDate(value)
                  setDateRangeError('')
                }}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyCustomDateRange}
                  className="h-10 rounded-full bg-[#1B47DB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1539B5]"
                >
                  Apply range
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomRangeOpen(false)
                    setDateRangeError('')
                  }}
                  className="h-10 rounded-full border border-[#232E32]/12 bg-white px-4 text-xs font-semibold text-[#232E32] transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
                >
                  Cancel
                </button>
              </div>
              {dateRangeError && (
                <p role="alert" className="text-xs font-medium text-[#B26552] sm:basis-full">
                  {dateRangeError}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 5 KPI Cards Row */}
        <section
          aria-label="Key financial metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
        >
          <article className="bg-hero-mesh relative flex flex-col justify-between rounded-[24px] p-5 text-white shadow-[0_18px_36px_-14px_rgba(27,71,219,0.5)]">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-white/90">
                Total Revenue
              </span>
              <a
                href="#ledger-section"
                aria-label="Jump to booking and payment records"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#232E32] transition-transform hover:scale-105"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-4">
              {isFinancialSummaryLoading ? (
                <div role="status" aria-live="polite" className="space-y-2 py-1">
                  <span className="block h-8 w-32 animate-pulse rounded-xl bg-white/25" />
                  <span className="block h-3 w-36 animate-pulse rounded bg-white/20" />
                  <span className="sr-only">Loading total revenue…</span>
                </div>
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight tabular-nums sm:text-[26px] 2xl:text-[30px]">
                    {formatCurrency(kpiSummary.grossRevenue)}
                  </p>
                  <p className="mt-0.5 text-xs text-white/75 tabular-nums">
                    Bookings and product costs
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs text-white/75">Live records · selected period</span>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] transition-transform hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#232E32]/85">
                Total Sales
              </span>
              <a
                href="#ledger-section"
                aria-label="View sales records"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-4">
              {isFinancialSummaryLoading ? (
                <div role="status" aria-live="polite" className="space-y-2 py-1">
                  <SkeletonBlock className="h-8 w-28" />
                  <p className="mt-0.5 text-xs text-[#232E32]/55">
                    Software, VPS, and IP sales
                  </p>
                  <span className="sr-only">Loading total sales…</span>
                </div>
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight text-[#232E32] tabular-nums sm:text-[26px] 2xl:text-[30px]">
                    {formatCurrency(kpiSummary.totalSales)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#232E32]/55">
                    Software, VPS, and IP sales
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#232E32]/55">
              <TrendingUp className="h-3.5 w-3.5 text-[#1B47DB]" />
              Total product inflows
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] transition-transform hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#232E32]/85">
                Total Expenses
              </span>
              <a
                href="#ledger-section"
                aria-label="View expense records"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] transition-colors hover:border-[#B26552] hover:text-[#B26552]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-4">
              {isFinancialSummaryLoading ? (
                <div role="status" aria-live="polite" className="space-y-2 py-1">
                  <SkeletonBlock className="h-8 w-28" />
                  <p className="mt-0.5 text-xs text-[#232E32]/55">
                    Recorded expense entries
                  </p>
                  <span className="sr-only">Loading total expenses…</span>
                </div>
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight text-[#232E32] tabular-nums sm:text-[26px] 2xl:text-[30px]">
                    {formatCurrency(kpiSummary.totalExpenses)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#232E32]/55">
                    Recorded expense entries
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#232E32]/55">
              <ArrowDownRight className="h-3.5 w-3.5 text-[#B26552]" />
              Recorded expense totals
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] transition-transform hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#232E32]/85">
                Total Profit
              </span>
              <a
                href="#ledger-section"
                aria-label="View paid transactions"
                onClick={() => {
                  setStatusFilter('paid')
                  setCurrentPage(1)
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] transition-colors hover:border-[#1B47DB] hover:text-[#1B47DB]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-4">
              {isFinancialSummaryLoading ? (
                <div role="status" aria-live="polite" className="space-y-2 py-1">
                  <SkeletonBlock className="h-8 w-28" />
                  <p className="mt-0.5 text-xs text-[#232E32]/55 tabular-nums">
                    Paid booking and product profit − expenses
                  </p>
                  <span className="sr-only">Loading total profit…</span>
                </div>
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight text-[#232E32] tabular-nums sm:text-[26px] 2xl:text-[30px]">
                    {formatCurrency(kpiSummary.netProfit)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#232E32]/55 tabular-nums">
                    Paid booking and product profit − expenses
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#232E32]/55">
              Calculated from live records
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] transition-transform hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-semibold text-[#232E32]/85">
                Pending Dues
              </span>
              <button
                type="button"
                aria-label="Filter transactions by due status"
                onClick={() => {
                  setStatusFilter('remaining')
                  setCurrentPage(1)
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] transition-colors hover:border-[#B26552] hover:text-[#B26552]"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              {isFinancialSummaryLoading ? (
                <div role="status" aria-live="polite" className="space-y-2 py-1">
                  <SkeletonBlock className="h-8 w-28" />
                  <SkeletonBlock className="h-3 w-40" />
                  <span className="sr-only">Loading pending dues…</span>
                </div>
              ) : (
                <>
                  <p className="text-2xl font-bold tracking-tight text-[#232E32] tabular-nums sm:text-[26px] 2xl:text-[30px]">
                    {formatCurrency(kpiSummary.pendingDues)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#232E32]/55 tabular-nums">
                    {kpiSummary.dueCount} outstanding records · all dates
                  </p>
                </>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#232E32]/55">
              Bookings, sales, and expenses
            </div>
          </article>
        </section>

        {/* Booking, Sales, and Payment Records */}
        <section
          id="ledger-section"
          className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#232E32]">
                Bookings, Sales & Payments
              </h2>
              <p className="text-xs text-[#232E32]/55">
                Booking, software, VPS, and IP sales or expense records
                {' '}({filteredTransactions.length} entries) · {statusFilter === 'remaining'
                  ? 'Outstanding balances · all dates'
                  : timeframeRangeLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter Pills */}
              <div className="flex items-center gap-1 rounded-full bg-[#EBEBEC]/75 p-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'paid', label: 'Paid' },
                    { id: 'remaining', label: 'Due' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(st.id)
                      setCurrentPage(1)
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${statusFilter === st.id
                        ? 'bg-white text-[#232E32] shadow-sm'
                        : 'text-[#232E32]/60 hover:text-[#232E32]'
                      }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Payment Method Filter */}
              <select
                aria-label="Filter by payment method"
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-full border border-[#232E32]/12 bg-white px-3.5 text-xs font-semibold text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
              >
                <option value="all">All Methods</option>
                <option value="UPI">UPI</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
                <option value="Not recorded">Not recorded</option>
              </select>
            </div>
          </div>

          {/* Responsive Table */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#232E32]/8 text-[11px] font-bold tracking-[0.08em] text-[#232E32]/45 uppercase">
                  <th className="pb-3 pr-4">Reference & Counterparty</th>
                  <th className="pb-3 pr-4">Channel</th>
                  <th className="pb-3 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#232E32]"
                    >
                      Date
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="pb-3 pr-4">Method</th>
                  <th className="pb-3 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-[#232E32]"
                    >
                      Amount
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="pb-3 pr-4">Balance / Dues</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232E32]/6 text-sm">
                {isLiveDataLoading ? (
                  <TableSkeletonRows
                    columns={7}
                    label="Loading live booking and payment records…"
                    rows={5}
                  />
                ) : paginatedTransactions.length > 0 ? (
                  paginatedTransactions.map((txn) => (
                    <tr
                      key={txn.id}
                      onClick={() => setSelectedTxn(txn)}
                      className="group cursor-pointer transition-colors hover:bg-[#EBEBEC]/40"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${txn.type === 'inflow'
                                ? 'bg-[#1B47DB]/10 text-[#1B47DB]'
                                : 'bg-[#B26552]/12 text-[#B26552]'
                              }`}
                          >
                            {txn.type === 'inflow' ? (
                              <ArrowDownRight className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#232E32] group-hover:text-[#1B47DB]">
                              {txn.counterparty}
                            </p>
                            <p className="truncate text-xs text-[#232E32]/55">
                              <span className="font-medium text-[#232E32]/75">
                                {txn.reference}
                              </span>{' '}
                              · {txn.subtitle}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${categoryBadgeStyles[txn.category]
                            }`}
                        >
                          {categoryLabels[txn.category]}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-[#232E32]/70 tabular-nums">
                        {formatDate(txn.date)}
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-[#232E32]/75">
                        {txn.method}
                      </td>
                      <td className="py-3.5 pr-4 font-bold text-[#232E32] tabular-nums">
                        <span
                          className={
                            txn.type === 'outflow' ? 'text-[#B26552]' : ''
                          }
                        >
                          {txn.type === 'outflow' ? '-' : '+'}
                          {formatCurrency(txn.amount)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-semibold tabular-nums">
                        {txn.dues > 0 ? (
                          <span className="text-[#B26552]">
                            {formatCurrency(txn.dues)} due
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#232E32]/55">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#1B47DB]" />
                            Cleared
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeStyles[txn.status]
                            }`}
                        >
                          {statusLabels[txn.status]}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-[#232E32]/55"
                    >
                      No transactions match your current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#232E32]/8 pt-4 text-xs text-[#232E32]/60">
            <span>
              Showing{' '}
              <strong className="text-[#232E32]">
                {filteredTransactions.length === 0
                  ? 0
                  : (safePage - 1) * pageSize + 1}
              </strong>
              –
              <strong className="text-[#232E32]">
                {Math.min(safePage * pageSize, filteredTransactions.length)}
              </strong>{' '}
              of <strong className="text-[#232E32]">{filteredTransactions.length}</strong>{' '}
              transactions
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] disabled:opacity-40 hover:bg-[#EBEBEC]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-semibold text-[#232E32] tabular-nums">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#232E32]/12 bg-white text-[#232E32] disabled:opacity-40 hover:bg-[#EBEBEC]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Transaction Detail Drawer / Modal */}
      {selectedTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#232E32]/40 backdrop-blur-[2px]"
            onClick={() => setSelectedTxn(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-[26px] border border-[#232E32]/10 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${categoryBadgeStyles[selectedTxn.category]
                    }`}
                >
                  {categoryLabels[selectedTxn.category]}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#232E32]">
                  {selectedTxn.counterparty}
                </h3>
                <p className="text-xs text-[#232E32]/60">
                  {selectedTxn.reference} · {selectedTxn.subtitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close transaction details"
                onClick={() => setSelectedTxn(null)}
                className="rounded-full p-1.5 text-[#232E32]/50 hover:bg-[#EBEBEC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#EBEBEC]/55 p-4 text-xs">
              <div>
                <p className="text-[#232E32]/55">
                  {selectedTxn.source === 'sale' ? 'Actual Amount' : 'Total Amount'}
                </p>
                <p className="mt-0.5 text-base font-bold text-[#232E32] tabular-nums">
                  {formatCurrency(selectedTxn.amount)}
                </p>
              </div>
              {selectedTxn.source === 'sale' && (
                <>
                  <div>
                    <p className="text-[#232E32]/55">Cost Amount</p>
                    <p className="mt-0.5 text-base font-bold text-[#232E32] tabular-nums">
                      {selectedTxn.costAmount == null
                        ? 'Not entered'
                        : formatCurrency(selectedTxn.costAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#232E32]/55">Profit</p>
                    <p className="mt-0.5 text-base font-bold text-[#1B47DB] tabular-nums">
                      {selectedTxn.profit == null
                        ? selectedTxn.costAmount == null
                          ? 'Cost not entered'
                          : 'Pending'
                        : formatCurrency(selectedTxn.profit)}
                    </p>
                  </div>
                </>
              )}
              <div>
                <p className="text-[#232E32]/55">Paid Amount</p>
                <p className="mt-0.5 text-base font-bold text-[#1B47DB] tabular-nums">
                  {formatCurrency(selectedTxn.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-[#232E32]/55">Remaining Dues</p>
                <p className="mt-0.5 text-sm font-bold text-[#B26552] tabular-nums">
                  {formatCurrency(selectedTxn.dues)}
                </p>
              </div>
              <div>
                <p className="text-[#232E32]/55">Payment Method</p>
                <p className="mt-0.5 text-sm font-semibold text-[#232E32]">
                  {selectedTxn.method}
                </p>
              </div>
              <div>
                <p className="text-[#232E32]/55">Date</p>
                <p className="mt-0.5 text-sm font-semibold text-[#232E32]">
                  {formatDate(selectedTxn.date)}
                </p>
              </div>
              <div>
                <p className="text-[#232E32]/55">Status</p>
                <span
                  className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyles[selectedTxn.status]
                    }`}
                >
                  {statusLabels[selectedTxn.status]}
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {selectedTxn.source === 'agent' && (
                <Link
                  to="/agents"
                  className="rounded-full border border-[#232E32]/15 px-4 py-2 text-xs font-semibold text-[#232E32] hover:bg-[#EBEBEC]"
                >
                  Open Agents
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSelectedTxn(null)}
                className="rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1539B5]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Entry Sale Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#232E32]/40 backdrop-blur-[2px]"
            onClick={() => setIsQuickAddOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-[26px] border border-[#232E32]/10 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#1B47DB] uppercase">
                  New Sale Entry
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-[#232E32]">
                  Record Quick Sale
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close quick entry modal"
                onClick={() => setIsQuickAddOpen(false)}
                className="rounded-full p-1.5 text-[#232E32]/50 hover:bg-[#EBEBEC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSaleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-2">
                {(['software', 'vps', 'ip'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEntryCategory(cat)}
                    className={`rounded-xl py-2 text-xs font-semibold uppercase transition-all ${entryCategory === cat
                        ? 'bg-[#1B47DB] text-white'
                        : 'bg-[#EBEBEC]/75 text-[#232E32]/70 hover:bg-[#EBEBEC]'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={entryCustomer}
                    onChange={(e) => setEntryCustomer(e.target.value)}
                    placeholder="e.g. Priya Verma"
                    className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={entryPhone}
                    onChange={(e) => setEntryPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                  {entryCategory === 'software'
                    ? 'Software / Plan Name'
                    : 'Series / Node Name'}
                </label>
                <input
                  type="text"
                  required
                  value={entryItemName}
                  onChange={(e) => setEntryItemName(e.target.value)}
                  placeholder={
                    entryCategory === 'software'
                      ? 'Business Suite Pro License'
                      : 'Series IND-MUM-08'
                  }
                  className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Actual Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={entryActualAmount}
                    onChange={(e) => setEntryActualAmount(e.target.value)}
                    placeholder="15000"
                    className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Cost Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={entryCostAmount}
                    onChange={(e) => setEntryCostAmount(e.target.value)}
                    placeholder="9000"
                    className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Paid Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={entryPaid}
                    onChange={(e) => setEntryPaid(e.target.value)}
                    placeholder="12000"
                    className="h-10 w-full rounded-xl border border-[#232E32]/12 px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Dues (₹)
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={entryActualAmount === '' ? '' : quickSaleFinancials.dues}
                    className="h-10 w-full rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#232E32]/75">
                    Profit (when paid equals cost)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={entryCostAmount === ''
                      ? 'Enter cost amount'
                      : quickSaleFinancials.profit === null
                        ? 'Pending'
                        : formatCurrency(quickSaleFinancials.profit)}
                    className="h-10 w-full rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                  />
                </div>
              </div>

              {entryNotice && (
                <p className="rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]">
                  {entryNotice}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isQuickSaving}
                  onClick={() => setIsQuickAddOpen(false)}
                  className="rounded-full border border-[#232E32]/15 px-4 py-2 text-xs font-semibold text-[#232E32] hover:bg-[#EBEBEC] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isQuickSaving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1539B5] disabled:opacity-70"
                >
                  {isQuickSaving && <Spinner className="h-3.5 w-3.5" />}
                  {isQuickSaving ? 'Saving…' : 'Save Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}

export default FintechDashboardPage
