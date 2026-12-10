import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ChevronDown, Pencil, Plus, Trash2, Wallet, X } from 'lucide-react'
import AppShell from './components/AppShell'
import { CardListSkeleton, Spinner } from './components/Loaders'
import DateField from './DateField'
import { formatDate, getDateAfter30Days } from './dates'
import {
  type NewExpenseEntry,
  type ExpenseCategory,
  type ExpenseEntry,
} from './expenses'
import {
  createExpense,
  deleteExpense,
  getExpensesSummary,
  listExpenses,
  updateExpense,
  type CommerceSummary,
} from './services/commerce.api'
import { calculateCommerceFinancials } from './services/commerceCalculations'

const expenseCategories: Record<
  ExpenseCategory,
  { title: string; description: string }
> = {
  software: {
    title: 'Software expenses',
    description:
      'Track software subscriptions, licenses, and other software costs.',
  },
  vps: {
    title: 'VPS expenses',
    description: 'Track VPS hosting and server costs.',
  },
  ip: {
    title: 'IP expenses',
    description: 'Track IP address and related network costs.',
  },
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
  style: 'currency',
  currency: 'INR',
})

function isExpenseCategory(value: string | undefined): value is ExpenseCategory {
  return value === 'software' || value === 'vps' || value === 'ip'
}

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function ExpensesPage() {
  const { category: categoryParam } = useParams()
  const category = isExpenseCategory(categoryParam) ? categoryParam : null

  if (!category) {
    return <Navigate replace to="/dashboard" />
  }

  return <ExpenseCategoryPage category={category} key={category} />
}

function ExpenseCategoryPage({ category }: { category: ExpenseCategory }) {
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([])
  const [summary, setSummary] = useState<CommerceSummary>({
    totalRecords: 0,
    totalAmount: 0,
    totalCostAmount: 0,
    paidAmount: 0,
    totalDues: 0,
    dueRecords: 0,
    totalProfit: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [date, setDate] = useState(getLocalDateValue)
  const [name, setName] = useState('')
  const [series, setSeries] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [notice, setNotice] = useState('')
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null)
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    Promise.allSettled([listExpenses(), getExpensesSummary({ category })])
      .then(([expensesResult, summaryResult]) => {
        if (!isMounted) return
        if (expensesResult.status === 'fulfilled') {
          setExpenses(expensesResult.value)
        } else {
          setNotice(
            expensesResult.reason instanceof Error
              ? expensesResult.reason.message
              : 'Unable to load expenses.',
          )
        }
        if (summaryResult.status === 'fulfilled') {
          setSummary(summaryResult.value)
        } else {
          setNotice(
            summaryResult.reason instanceof Error
              ? summaryResult.reason.message
              : 'Unable to load expense summary.',
          )
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [category])

  const categoryInfo = expenseCategories[category]
  const endDate = getDateAfter30Days(date)
  const calculatedFinancials = calculateCommerceFinancials(
    Number(totalAmount),
    Number(paidAmount),
    null,
  )
  const categoryExpenses = expenses
    .filter((expense) => expense.category === category)
    .filter((expense) => {
      const q = searchQuery.trim().toLowerCase()
      if (!q) return true
      const label = expense.category === 'software' ? expense.name : expense.series
      return label.toLowerCase().includes(q)
    })
    .sort((left, right) => right.date.localeCompare(left.date))
  function closeForm() {
    setIsFormOpen(false)
    setEditingExpenseId(null)
    setDate(getLocalDateValue())
    setName('')
    setSeries('')
    setTotalAmount('')
    setPaidAmount('')
    setNotice('')
  }

  function openNewExpenseForm() {
    closeForm()
    setIsFormOpen(true)
  }

  function editExpense(expense: ExpenseEntry) {
    setEditingExpenseId(expense.id)
    setDate(expense.date)
    setTotalAmount(String(expense.totalAmount))
    setPaidAmount(String(expense.paidAmount))
    if (expense.category === 'software') {
      setName(expense.name)
      setSeries('')
    } else {
      setName('')
      setSeries(expense.series)
    }
    setNotice('')
    setIsFormOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const numericTotal = Number(totalAmount)
    const numericPaid = Number(paidAmount)
    if (!Number.isFinite(numericTotal) || numericTotal <= 0) {
      setNotice('Enter a total amount greater than zero.')
      return
    }
    if (!Number.isFinite(numericPaid) || numericPaid < 0) {
      setNotice('Enter a valid paid amount of zero or greater.')
      return
    }
    if (numericPaid > numericTotal) {
      setNotice('Paid amount cannot exceed the total amount.')
      return
    }

    let nextExpense: NewExpenseEntry
    if (category === 'software') {
      const trimmedName = name.trim()
      if (!trimmedName) {
        setNotice('Enter a name for this software expense.')
        return
      }

      nextExpense = {
        category,
        date,
        name: trimmedName,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
      }
    } else {
      const trimmedSeries = series.trim()
      if (!trimmedSeries) {
        setNotice('Enter a series for this expense.')
        return
      }

      nextExpense = {
        category,
        series: trimmedSeries,
        date,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
      }
    }
    setIsSaving(true)
    try {
      if (editingExpenseId) {
        const updatedExpense = await updateExpense(editingExpenseId, nextExpense)
        setExpenses((currentExpenses) =>
          currentExpenses.map((expense) =>
            expense.id === updatedExpense.id ? updatedExpense : expense,
          ),
        )
      } else {
        const savedExpense = await createExpense(nextExpense)
        setExpenses((currentExpenses) => [savedExpense, ...currentExpenses])
      }
      closeForm()
      void getExpensesSummary({ category })
        .then(setSummary)
        .catch((error: unknown) => {
          setNotice(
            error instanceof Error
              ? `Expense saved, but its summary could not be refreshed: ${error.message}`
              : 'Expense saved, but its summary could not be refreshed.',
          )
        })
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save this expense.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteExpense(expense: ExpenseEntry) {
    const itemLabel = expense.category === 'software' ? expense.name : expense.series
    if (!window.confirm(
      `Permanently delete the ${itemLabel} expense? This cannot be undone.`,
    )) {
      return
    }

    setDeletingExpenseId(expense.id)
    setNotice('')
    try {
      await deleteExpense(expense.id)
      setExpenses((currentExpenses) =>
        currentExpenses.filter((currentExpense) => currentExpense.id !== expense.id),
      )
      setExpandedExpenseId((currentId) => currentId === expense.id ? null : currentId)
      try {
        setSummary(await getExpensesSummary({ category }))
      } catch (error) {
        setNotice(
          error instanceof Error
            ? `Expense deleted, but its summary could not be refreshed: ${error.message}`
            : 'Expense deleted, but its summary could not be refreshed.',
        )
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to delete this expense.')
    } finally {
      setDeletingExpenseId(null)
    }
  }

  return (
    <AppShell
      isSyncing={isLoading}
      onSearchChange={setSearchQuery}
      searchPlaceholder={`Search ${categoryInfo.title.toLowerCase()}...`}
      searchQuery={searchQuery}
    >
      <div className="space-y-4 lg:space-y-5">
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-8">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
              Expense Tracking
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-[28px]">
              {categoryInfo.title}
            </h1>
            <p className="mt-1 text-sm text-[#232E32]/60">
              {categoryInfo.description}
            </p>
          </div>

          <div className="bg-dark-mesh flex flex-col justify-between rounded-[24px] p-5 text-white shadow-[0_18px_36px_-14px_rgba(35,46,50,0.45)] sm:p-6 lg:col-span-4">
            <span className="text-xs font-semibold text-white/70 uppercase tracking-wider">
              Total Outflow
            </span>
            {isLoading ? (
              <div role="status" aria-live="polite" className="mt-2 space-y-2">
                <span className="block h-8 w-32 animate-pulse rounded-xl bg-white/20" />
                <span className="block h-3 w-40 animate-pulse rounded bg-white/15" />
                <span className="sr-only">Loading expense summary…</span>
              </div>
            ) : (
              <>
                <strong className="mt-2 text-2xl font-bold text-[#94B5E3] tabular-nums sm:text-3xl">
                  {currencyFormatter.format(summary.totalAmount)}
                </strong>
                <span className="mt-2 text-xs text-white/60">
                  Paid {currencyFormatter.format(summary.paidAmount)}
                  {' · '}Dues {currencyFormatter.format(summary.totalDues)}
                </span>
              </>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                Expense History
              </p>
              <h2 className="text-lg font-bold text-[#232E32]">All entries</h2>
            </div>
            <button
              aria-expanded={isFormOpen}
              onClick={() => {
                if (isFormOpen) {
                  closeForm()
                } else {
                  openNewExpenseForm()
                }
              }}
              disabled={isSaving}
              type="button"
              className="inline-flex items-center gap-2 rounded-full bg-[#1B47DB] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1539B5]"
            >
              {isFormOpen ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Close form
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Add expense
                </>
              )}
            </button>
          </div>

          {isFormOpen && (
            <form
              onSubmit={handleSubmit}
              className="mt-5 rounded-2xl border border-[#1B47DB]/18 bg-[#EBEBEC]/35 p-5"
            >
              <h3 className="mb-4 text-base font-bold text-[#232E32]">
                {editingExpenseId ? 'Update expense' : 'Add expense'}
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {category === 'software' ? (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseName"
                      >
                        Name
                      </label>
                      <input
                        id="expenseName"
                        maxLength={140}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Software or subscription name"
                        required
                        value={name}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <DateField
                      id="expenseDate"
                      label="Expense date (DD/MM/YY)"
                      onChange={setDate}
                      value={date}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseEndDate"
                      >
                        End date (DD/MM/YY, auto)
                      </label>
                      <input
                        id="expenseEndDate"
                        readOnly
                        type="text"
                        value={formatDate(endDate)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseTotalAmount"
                      >
                        Total amount (₹)
                      </label>
                      <input
                        id="expenseTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expensePaidAmount"
                      >
                        Paid amount (₹)
                      </label>
                      <input
                        id="expensePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseDues"
                      >
                        Dues (₹)
                      </label>
                      <input
                        id="expenseDues"
                        readOnly
                        step="0.01"
                        type="number"
                        value={calculatedFinancials.dues}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseSeries"
                      >
                        Series
                      </label>
                      <input
                        id="expenseSeries"
                        maxLength={140}
                        onChange={(event) => setSeries(event.target.value)}
                        placeholder="Series or service name"
                        required
                        value={series}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <DateField
                      id="expenseDate"
                      label="Date (DD/MM/YY)"
                      onChange={setDate}
                      value={date}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseEndDate"
                      >
                        End date (DD/MM/YY, auto)
                      </label>
                      <input
                        id="expenseEndDate"
                        readOnly
                        type="text"
                        value={formatDate(endDate)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseTotalAmount"
                      >
                        Total amount (₹)
                      </label>
                      <input
                        id="expenseTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expensePaidAmount"
                      >
                        Paid amount (₹)
                      </label>
                      <input
                        id="expensePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="expenseInfrastructureDues"
                      >
                        Dues (₹)
                      </label>
                      <input
                        id="expenseInfrastructureDues"
                        readOnly
                        step="0.01"
                        type="number"
                        value={calculatedFinancials.dues}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                  </>
                )}
              </div>

              <p className="mt-3 text-xs text-[#232E32]/55">
                Dues and payment status are calculated from total and paid amounts.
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
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  className="rounded-full border border-[#232E32]/15 bg-white px-4 py-2 text-xs font-semibold text-[#232E32] hover:bg-[#EBEBEC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1B47DB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1539B5] disabled:opacity-70"
                >
                  {isSaving && <Spinner className="h-3.5 w-3.5" />}
                  {isSaving
                    ? 'Saving…'
                    : editingExpenseId
                      ? 'Update expense'
                      : 'Save expense'}
                </button>
              </div>
            </form>
          )}

          {!isFormOpen && notice && (
            <p
              aria-live="polite"
              role="alert"
              className="mt-4 rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
            >
              {notice}
            </p>
          )}

          {isLoading ? (
            <CardListSkeleton
              columnsClass="grid-cols-1 md:grid-cols-2"
              count={4}
              label="Loading expenses…"
            />
          ) : categoryExpenses.length > 0 ? (
            <ul className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {categoryExpenses.map((expense) => {
                const expenseEndDate = getDateAfter30Days(expense.date)
                const isExpanded = expandedExpenseId === expense.id
                const expenseDetailsId = `expense-details-${expense.id}`
                return (
                  <li
                    key={expense.id}
                    className="overflow-hidden rounded-2xl border border-[#232E32]/8 bg-[#EBEBEC]/30"
                  >
                    <div className="flex items-center gap-2 p-4">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={expenseDetailsId}
                        onClick={() =>
                          setExpandedExpenseId((currentId) =>
                            currentId === expense.id ? null : expense.id,
                          )
                        }
                        className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                      >
                        <strong className="truncate text-sm font-bold text-[#232E32]">
                          {expense.category === 'software' ? expense.name : expense.series}
                        </strong>
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right">
                            <span className="block text-[11px] font-medium text-[#232E32]/55">
                              {formatDate(expense.date)} → {formatDate(expenseEndDate)}
                            </span>
                            <span className="mt-0.5 block text-xs font-bold text-[#232E32] tabular-nums">
                              {currencyFormatter.format(expense.totalAmount)}
                            </span>
                          </div>
                          <ChevronDown
                            aria-hidden="true"
                            className={`h-4 w-4 text-[#232E32]/50 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${expense.category === 'software' ? expense.name : expense.series} expense`}
                        onClick={() => editExpense(expense)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#232E32]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#232E32] hover:border-[#1B47DB] hover:text-[#1B47DB]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${expense.category === 'software' ? expense.name : expense.series} expense`}
                        disabled={deletingExpenseId === expense.id}
                        onClick={() => void handleDeleteExpense(expense)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B26552]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#B26552] hover:border-[#B26552] hover:bg-[#B26552]/5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                    <div
                      id={expenseDetailsId}
                      hidden={!isExpanded}
                      className="border-t border-[#232E32]/8 bg-white/70 px-4 pb-4"
                    >
                      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                        <div>
                          <dt className="text-[#232E32]/55">
                            {expense.category === 'software' ? 'Software' : 'Series'}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {expense.category === 'software' ? expense.name : expense.series}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Start date</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {formatDate(expense.date)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">End date</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {formatDate(expenseEndDate)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Total</dt>
                          <dd className="mt-0.5 font-bold text-[#232E32] tabular-nums">
                            {currencyFormatter.format(expense.totalAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Paid</dt>
                          <dd className="mt-0.5 font-bold text-[#1B47DB] tabular-nums">
                            {currencyFormatter.format(expense.paidAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Dues</dt>
                          <dd className="mt-0.5 font-bold text-[#B26552] tabular-nums">
                            {currencyFormatter.format(expense.dues)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Status</dt>
                          <dd className="mt-0.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                expense.status === 'paid'
                                  ? 'bg-[#1B47DB]/12 text-[#1B47DB]'
                                  : 'bg-[#B26552]/14 text-[#B26552]'
                              }`}
                            >
                              {expense.status === 'paid' ? 'Paid' : 'Remaining'}
                            </span>
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#232E32]/15 py-12 text-center">
              <Wallet className="h-7 w-7 text-[#232E32]/35" />
              <h3 className="mt-2.5 text-sm font-bold text-[#232E32]">
                No {categoryInfo.title.toLocaleLowerCase()} recorded
              </h3>
              <p className="mt-1 text-xs text-[#232E32]/55">
                Add your first expense to start tracking this category.
              </p>
            </div>
          )}
          <p className="mt-4 text-xs text-[#232E32]/45">
            Expenses are saved to your account and reflected in the dashboard overview.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export default ExpensesPage
