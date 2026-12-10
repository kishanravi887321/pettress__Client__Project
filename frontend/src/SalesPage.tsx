import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ChevronDown, Pencil, Phone, Plus, Receipt, Trash2, X } from 'lucide-react'
import AppShell from './components/AppShell'
import { CardListSkeleton, Spinner } from './components/Loaders'
import DateField from './DateField'
import { formatDate, getDateAfter30Days } from './dates'
import {
  type NewSaleEntry,
  type SaleCategory,
  type SaleEntry,
} from './sales'
import {
  createSale,
  deleteSale,
  getSalesSummary,
  listSales,
  updateSale,
  type CommerceSummary,
} from './services/commerce.api'
import { calculateCommerceFinancials } from './services/commerceCalculations'

const salesCategories: Record<
  SaleCategory,
  { title: string; description: string }
> = {
  software: {
    title: 'Software sales',
    description: 'Track software sales, customer payments, and dues.',
  },
  vps: {
    title: 'VPS sales',
    description: 'Track VPS sales and customer payments.',
  },
  ip: {
    title: 'IP sales',
    description: 'Track IP sales and customer payments.',
  },
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
  style: 'currency',
  currency: 'INR',
})

function isSaleCategory(value: string | undefined): value is SaleCategory {
  return value === 'software' || value === 'vps' || value === 'ip'
}

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function SalesPage() {
  const { category: categoryParam } = useParams()
  const category = isSaleCategory(categoryParam) ? categoryParam : null

  if (!category) {
    return <Navigate replace to="/dashboard" />
  }

  return <SaleCategoryPage category={category} key={category} />
}

function SaleCategoryPage({ category }: { category: SaleCategory }) {
  const [sales, setSales] = useState<SaleEntry[]>([])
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
  const [deletingSaleId, setDeletingSaleId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [name, setName] = useState('')
  const [series, setSeries] = useState('')
  const [date, setDate] = useState(getLocalDateValue)
  const [actualAmount, setActualAmount] = useState('')
  const [costAmount, setCostAmount] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [notice, setNotice] = useState('')
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null)
  const [expandedSaleId, setExpandedSaleId] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    Promise.allSettled([listSales(), getSalesSummary({ category })])
      .then(([salesResult, summaryResult]) => {
        if (!isMounted) return
        if (salesResult.status === 'fulfilled') {
          setSales(salesResult.value)
        } else {
          setNotice(
            salesResult.reason instanceof Error
              ? salesResult.reason.message
              : 'Unable to load sales.',
          )
        }
        if (summaryResult.status === 'fulfilled') {
          setSummary(summaryResult.value)
        } else {
          setNotice(
            summaryResult.reason instanceof Error
              ? summaryResult.reason.message
              : 'Unable to load sales summary.',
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

  const categoryInfo = salesCategories[category]
  const endDate = getDateAfter30Days(date)
  const calculatedFinancials = calculateCommerceFinancials(
    Number(actualAmount),
    Number(paidAmount),
    costAmount === '' ? null : Number(costAmount),
  )
  const categorySales = sales
    .filter((sale) => sale.category === category)
    .filter((sale) => {
      const q = searchQuery.trim().toLowerCase()
      if (!q) return true
      const itemLabel = sale.category === 'software' ? sale.name : sale.series
      return `${sale.customerName} ${sale.customerPhone} ${itemLabel}`
        .toLowerCase()
        .includes(q)
    })
    .sort((left, right) => right.date.localeCompare(left.date))
  function closeForm() {
    setIsFormOpen(false)
    setEditingSaleId(null)
    setCustomerName('')
    setCustomerPhone('')
    setName('')
    setSeries('')
    setDate(getLocalDateValue())
    setActualAmount('')
    setCostAmount('')
    setPaidAmount('')
    setNotice('')
  }

  function openNewSaleForm() {
    closeForm()
    setIsFormOpen(true)
  }

  function editSale(sale: SaleEntry) {
    setEditingSaleId(sale.id)
    setCustomerName(sale.customerName)
    setCustomerPhone(sale.customerPhone)
    setDate(sale.date)
    setActualAmount(String(sale.actualAmount))
    setCostAmount(sale.costAmount === null ? '' : String(sale.costAmount))
    setPaidAmount(String(sale.paidAmount))
    if (sale.category === 'software') {
      setName(sale.name)
      setSeries('')
    } else {
      setName('')
      setSeries(sale.series)
    }
    setNotice('')
    setIsFormOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedCustomerName = customerName.trim()
    const trimmedCustomerPhone = customerPhone.trim()
    const phoneDigits = trimmedCustomerPhone.replace(/\D/g, '').length
    if (!trimmedCustomerName) {
      setNotice('Enter the customer’s name.')
      return
    }
    if (phoneDigits < 7 || phoneDigits > 15) {
      setNotice('Enter a customer phone number with 7 to 15 digits.')
      return
    }

    const numericActualAmount = Number(actualAmount)
    const numericCostAmount = Number(costAmount)
    const numericPaid = Number(paidAmount)
    if (!Number.isFinite(numericActualAmount) || numericActualAmount <= 0) {
      setNotice('Enter an actual amount greater than zero.')
      return
    }
    if (costAmount.trim() === '' || !Number.isFinite(numericCostAmount) || numericCostAmount < 0) {
      setNotice('Enter a valid cost amount of zero or greater.')
      return
    }
    if (!Number.isFinite(numericPaid) || numericPaid < 0) {
      setNotice('Enter a valid paid amount of zero or greater.')
      return
    }
    let nextSale: NewSaleEntry
    if (category === 'software') {
      const trimmedName = name.trim()
      if (!trimmedName) {
        setNotice('Enter a name for this software sale.')
        return
      }

      nextSale = {
        category,
        customerName: trimmedCustomerName,
        customerPhone: trimmedCustomerPhone,
        name: trimmedName,
        date,
        actualAmount: numericActualAmount,
        costAmount: numericCostAmount,
        paidAmount: numericPaid,
      }
    } else {
      const trimmedSeries = series.trim()
      if (!trimmedSeries) {
        setNotice('Enter a series for this sale.')
        return
      }

      nextSale = {
        category,
        customerName: trimmedCustomerName,
        customerPhone: trimmedCustomerPhone,
        series: trimmedSeries,
        date,
        actualAmount: numericActualAmount,
        costAmount: numericCostAmount,
        paidAmount: numericPaid,
      }
    }

    setIsSaving(true)
    try {
      if (editingSaleId) {
        const updatedSale = await updateSale(editingSaleId, nextSale)
        setSales((currentSales) =>
          currentSales.map((sale) => sale.id === updatedSale.id ? updatedSale : sale),
        )
      } else {
        const savedSale = await createSale(nextSale)
        setSales((currentSales) => [savedSale, ...currentSales])
      }
      closeForm()
      void getSalesSummary({ category })
        .then(setSummary)
        .catch((error: unknown) => {
          setNotice(
            error instanceof Error
              ? `Sale saved, but its summary could not be refreshed: ${error.message}`
              : 'Sale saved, but its summary could not be refreshed.',
          )
        })
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save this sale.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteSale(sale: SaleEntry) {
    const itemLabel = sale.category === 'software' ? sale.name : sale.series
    if (!window.confirm(
      `Permanently delete the sale for ${sale.customerName} (${itemLabel})? This cannot be undone.`,
    )) {
      return
    }

    setDeletingSaleId(sale.id)
    setNotice('')
    try {
      await deleteSale(sale.id)
      setSales((currentSales) =>
        currentSales.filter((currentSale) => currentSale.id !== sale.id),
      )
      setExpandedSaleId((currentId) => currentId === sale.id ? null : currentId)
      try {
        setSummary(await getSalesSummary({ category }))
      } catch (error) {
        setNotice(
          error instanceof Error
            ? `Sale deleted, but its summary could not be refreshed: ${error.message}`
            : 'Sale deleted, but its summary could not be refreshed.',
        )
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to delete this sale.')
    } finally {
      setDeletingSaleId(null)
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
        {/* Header + Total Hero */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-8">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
              Sales Tracking
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-[28px]">
              {categoryInfo.title}
            </h1>
            <p className="mt-1 text-sm text-[#232E32]/60">
              {categoryInfo.description}
            </p>
          </div>

          <div className="bg-hero-mesh flex flex-col justify-between rounded-[24px] p-5 text-white shadow-[0_18px_36px_-14px_rgba(27,71,219,0.45)] sm:p-6 lg:col-span-4">
            <span className="text-xs font-semibold text-white/80 uppercase tracking-wider">
              Actual Sales Amount
            </span>
            {isLoading ? (
              <div role="status" aria-live="polite" className="mt-2 space-y-2">
                <span className="block h-8 w-32 animate-pulse rounded-xl bg-white/25" />
                <span className="block h-3 w-44 animate-pulse rounded bg-white/20" />
                <span className="block h-3 w-40 animate-pulse rounded bg-white/15" />
                <span className="sr-only">Loading sales summary…</span>
              </div>
            ) : (
              <>
                <strong className="mt-2 text-2xl font-bold tabular-nums sm:text-3xl">
                  {currencyFormatter.format(summary.totalAmount)}
                </strong>
                <span className="mt-2 text-xs text-white/75 tabular-nums">
                  Collected: {currencyFormatter.format(summary.paidAmount)}
                  {' · '}Dues: {currencyFormatter.format(summary.totalDues)}
                </span>
                <span className="mt-1 text-xs text-white/75 tabular-nums">
                  Profit from fully paid sales: {currencyFormatter.format(summary.totalProfit)}
                </span>
              </>
            )}
          </div>
        </section>

        {/* Sales List & Form */}
        <section className="rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#232E32]/45 uppercase">
                Sales History
              </p>
              <h2 className="text-lg font-bold text-[#232E32]">All sales</h2>
            </div>
            <button
              aria-expanded={isFormOpen}
              onClick={() => {
                if (isFormOpen) {
                  closeForm()
                } else {
                  openNewSaleForm()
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
                  Add sale
                </>
              )}
            </button>
          </div>

          {isFormOpen && (
            <form
              onSubmit={handleSubmit}
              className="mt-5 rounded-2xl border border-[#1B47DB]/18 bg-[#EBEBEC]/35 p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#232E32]">
                  {editingSaleId ? 'Update sale' : 'Add sale'}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-xs font-semibold text-[#232E32]/75"
                    htmlFor="saleCustomerName"
                  >
                    Customer name
                  </label>
                  <input
                    autoComplete="name"
                    id="saleCustomerName"
                    maxLength={100}
                    onChange={(event) => setCustomerName(event.target.value)}
                    required
                    value={customerName}
                    className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-xs font-semibold text-[#232E32]/75"
                    htmlFor="saleCustomerPhone"
                  >
                    Customer number
                  </label>
                  <input
                    autoComplete="tel"
                    id="saleCustomerPhone"
                    inputMode="tel"
                    maxLength={24}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    required
                    type="tel"
                    value={customerPhone}
                    className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                  />
                </div>
                {category === 'software' ? (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleSoftwareName"
                      >
                        Name
                      </label>
                      <input
                        id="saleSoftwareName"
                        maxLength={140}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Software or subscription name"
                        required
                        value={name}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <DateField
                      id="saleDate"
                      label="Date (DD/MM/YY)"
                      onChange={setDate}
                      value={date}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleEndDate"
                      >
                        End date (DD/MM/YY, auto)
                      </label>
                      <input
                        id="saleEndDate"
                        readOnly
                        type="text"
                        value={formatDate(endDate)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleActualAmount"
                      >
                        Actual amount (₹)
                      </label>
                      <input
                        id="saleActualAmount"
                        min="0.01"
                        onChange={(event) => setActualAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={actualAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleCostAmount"
                      >
                        Cost amount (₹)
                      </label>
                      <input
                        id="saleCostAmount"
                        min="0"
                        onChange={(event) => setCostAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={costAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="salePaidAmount"
                      >
                        Paid amount (₹)
                      </label>
                      <input
                        id="salePaidAmount"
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
                        htmlFor="saleDues"
                      >
                        Dues (₹)
                      </label>
                      <input
                        id="saleDues"
                        readOnly
                        step="0.01"
                        type="number"
                        value={actualAmount === '' ? '' : calculatedFinancials.dues}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleProfit"
                      >
                        Profit (when paid equals cost)
                      </label>
                      <input
                        id="saleProfit"
                        readOnly
                        type="text"
                        value={calculatedFinancials.profit === null
                          ? 'Pending'
                          : currencyFormatter.format(calculatedFinancials.profit)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleSeries"
                      >
                        Series
                      </label>
                      <input
                        id="saleSeries"
                        maxLength={140}
                        onChange={(event) => setSeries(event.target.value)}
                        placeholder="Series or service name"
                        required
                        value={series}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <DateField
                      id="saleDate"
                      label="Date (DD/MM/YY)"
                      onChange={setDate}
                      value={date}
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleEndDate"
                      >
                        End date (DD/MM/YY, auto)
                      </label>
                      <input
                        id="saleEndDate"
                        readOnly
                        type="text"
                        value={formatDate(endDate)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleActualAmount"
                      >
                        Actual amount (₹)
                      </label>
                      <input
                        id="saleActualAmount"
                        min="0.01"
                        onChange={(event) => setActualAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={actualAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleCostAmount"
                      >
                        Cost amount (₹)
                      </label>
                      <input
                        id="saleCostAmount"
                        min="0"
                        onChange={(event) => setCostAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={costAmount}
                        className="h-10 rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus:border-[#1B47DB] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="salePaidAmount"
                      >
                        Paid amount (₹)
                      </label>
                      <input
                        id="salePaidAmount"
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
                        htmlFor="saleInfrastructureDues"
                      >
                        Dues (₹)
                      </label>
                      <input
                        id="saleInfrastructureDues"
                        readOnly
                        step="0.01"
                        type="number"
                        value={actualAmount === '' ? '' : calculatedFinancials.dues}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="text-xs font-semibold text-[#232E32]/75"
                        htmlFor="saleProfit"
                      >
                        Profit (when paid equals cost)
                      </label>
                      <input
                        id="saleProfit"
                        readOnly
                        type="text"
                        value={calculatedFinancials.profit === null
                          ? 'Pending'
                          : currencyFormatter.format(calculatedFinancials.profit)}
                        className="h-10 rounded-xl border border-[#232E32]/8 bg-[#EBEBEC]/60 px-3 text-sm text-[#232E32]/70"
                      />
                    </div>
                  </>
                )}
              </div>

              <p className="mt-3 text-xs text-[#232E32]/55">
                Dues = cost amount − paid amount. Profit = paid amount − actual amount, shown only when paid equals cost.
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
                    : editingSaleId
                      ? 'Update sale'
                      : 'Save sale'}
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
              label="Loading sales…"
            />
          ) : categorySales.length > 0 ? (
            <ul className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {categorySales.map((sale) => {
                const saleEndDate = getDateAfter30Days(sale.date)
                const isExpanded = expandedSaleId === sale.id
                const saleDetailsId = `sale-details-${sale.id}`
                return (
                  <li
                    key={sale.id}
                    className="overflow-hidden rounded-2xl border border-[#232E32]/8 bg-[#EBEBEC]/30"
                  >
                    <div className="flex items-center gap-2 p-4">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={saleDetailsId}
                        onClick={() =>
                          setExpandedSaleId((currentId) =>
                            currentId === sale.id ? null : sale.id,
                          )
                        }
                        className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#232E32]">
                            {sale.customerName}
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-[#1B47DB]">
                            {sale.category === 'software' ? sale.name : sale.series}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right">
                            <p className="text-[11px] text-[#232E32]/55">
                              {formatDate(sale.date)} → {formatDate(saleEndDate)}
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-[#232E32] tabular-nums">
                              {currencyFormatter.format(sale.actualAmount)}
                            </p>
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
                        aria-label={`Edit sale for ${sale.customerName}`}
                        onClick={() => editSale(sale)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#232E32]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#232E32] hover:border-[#1B47DB] hover:text-[#1B47DB]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete sale for ${sale.customerName}`}
                        disabled={deletingSaleId === sale.id}
                        onClick={() => void handleDeleteSale(sale)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B26552]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#B26552] hover:border-[#B26552] hover:bg-[#B26552]/5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="h-3 w-3" />
                        Delete
                      </button>
                    </div>

                    <div
                      id={saleDetailsId}
                      hidden={!isExpanded}
                      className="border-t border-[#232E32]/8 bg-white/70 px-4 pb-4"
                    >
                      <a
                        href={`tel:${sale.customerPhone.replace(/[^\d+]/g, '')}`}
                        className="mt-3 inline-flex items-center gap-1 text-xs text-[#232E32]/65 hover:text-[#1B47DB]"
                      >
                        <Phone className="h-3 w-3" />
                        {sale.customerPhone}
                      </a>
                      <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#232E32]/8 pt-3 text-xs sm:grid-cols-3">
                        <div>
                          <dt className="text-[#232E32]/55">Customer</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {sale.customerName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">
                            {sale.category === 'software' ? 'Software' : 'Series'}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {sale.category === 'software' ? sale.name : sale.series}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Sale date</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {formatDate(sale.date)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">End date</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {formatDate(saleEndDate)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Actual amount</dt>
                          <dd className="mt-0.5 font-bold text-[#232E32] tabular-nums">
                            {currencyFormatter.format(sale.actualAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Cost amount</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32] tabular-nums">
                            {sale.costAmount === null
                              ? 'Not entered'
                              : currencyFormatter.format(sale.costAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Paid</dt>
                          <dd className="mt-0.5 font-bold text-[#1B47DB] tabular-nums">
                            {currencyFormatter.format(sale.paidAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Dues</dt>
                          <dd className="mt-0.5 font-bold text-[#B26552] tabular-nums">
                            {currencyFormatter.format(sale.dues)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Profit</dt>
                          <dd className="mt-0.5 font-bold text-[#1B47DB] tabular-nums">
                            {sale.profit !== null
                              ? currencyFormatter.format(sale.profit)
                              : sale.costAmount === null
                                ? 'Cost not entered'
                                : 'Pending'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#232E32]/55">Status</dt>
                          <dd className="mt-0.5 font-semibold text-[#232E32]">
                            {sale.status === 'paid' ? 'Paid' : 'Remaining'}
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
              <Receipt className="h-7 w-7 text-[#232E32]/35" />
              <h3 className="mt-2.5 text-sm font-bold text-[#232E32]">
                No {categoryInfo.title.toLocaleLowerCase()} recorded
              </h3>
              <p className="mt-1 text-xs text-[#232E32]/55">
                Add your first sale to start tracking this category.
              </p>
            </div>
          )}
          <p className="mt-4 text-xs text-[#232E32]/45">
            Sales are saved to your account and reflected in the dashboard overview.
          </p>
        </section>
      </div>
    </AppShell>
  )
}

export default SalesPage
