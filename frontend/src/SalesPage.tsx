import { useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import { formatDate, getDateAfter30Days } from './dates'
import './AgentsPage.css'
import { loadSales, saveSales, type SaleCategory, type SaleEntry, type SaleStatus } from './sales'

const salesCategories: Record<SaleCategory, { title: string; description: string }> = {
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
  const [sales, setSales] = useState<SaleEntry[]>(loadSales)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [name, setName] = useState('')
  const [series, setSeries] = useState('')
  const [date, setDate] = useState(getLocalDateValue)
  const [totalAmount, setTotalAmount] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [dues, setDues] = useState('')
  const [status, setStatus] = useState<SaleStatus>('remaining')
  const [notice, setNotice] = useState('')

  const categoryInfo = salesCategories[category]
  const endDate = getDateAfter30Days(date)
  const categorySales = sales
    .filter((sale) => sale.category === category)
    .sort((left, right) => right.date.localeCompare(left.date))
  const total = categorySales.reduce((sum, sale) => sum + sale.totalAmount, 0)

  function closeForm() {
    setIsFormOpen(false)
    setCustomerName('')
    setCustomerPhone('')
    setName('')
    setSeries('')
    setDate(getLocalDateValue())
    setTotalAmount('')
    setPaidAmount('')
    setDues('')
    setStatus('remaining')
    setNotice('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

    let nextSale: SaleEntry
    if (category === 'software') {
      const trimmedName = name.trim()
      const numericDues = Number(dues)
      if (!trimmedName) {
        setNotice('Enter a name for this software sale.')
        return
      }
      if (!Number.isFinite(numericDues) || numericDues < 0) {
        setNotice('Enter valid dues of zero or greater.')
        return
      }

      nextSale = {
        id: crypto.randomUUID(),
        category,
        customerName: trimmedCustomerName,
        customerPhone: trimmedCustomerPhone,
        name: trimmedName,
        date,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
        dues: numericDues,
      }
    } else {
      const trimmedSeries = series.trim()
      if (!trimmedSeries) {
        setNotice('Enter a series for this sale.')
        return
      }

      nextSale = {
        id: crypto.randomUUID(),
        category,
        customerName: trimmedCustomerName,
        customerPhone: trimmedCustomerPhone,
        series: trimmedSeries,
        date,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
        status,
      }
    }

    const nextSales = [nextSale, ...sales]
    try {
      saveSales(nextSales)
    } catch {
      setNotice('Unable to save this sale in your browser. Check your storage settings and try again.')
      return
    }

    setSales(nextSales)
    closeForm()
  }

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agents-content">
        <section aria-labelledby="sales-page-title" className="agents-welcome expense-welcome">
          <div>
            <p className="agents-eyebrow">SALES TRACKING</p>
            <h1 id="sales-page-title">{categoryInfo.title}</h1>
            <p>{categoryInfo.description}</p>
          </div>
          <div aria-label={`Total sales ${currencyFormatter.format(total)}`} className="expense-total-card">
            <span>Total sales</span>
            <strong>{currencyFormatter.format(total)}</strong>
          </div>
        </section>

        <section aria-labelledby="sales-list-title" className="expense-panel">
          <div className="expense-panel-heading">
            <div>
              <p className="agents-eyebrow">SALES HISTORY</p>
              <h2 id="sales-list-title">All sales</h2>
            </div>
            <button
              aria-expanded={isFormOpen}
              className="record-add-button"
              onClick={() => {
                setIsFormOpen((isOpen) => !isOpen)
                setNotice('')
              }}
              type="button"
            >
              <span aria-hidden="true">{isFormOpen ? '×' : '＋'}</span>
              {isFormOpen ? 'Close form' : 'Add sale'}
            </button>
          </div>

          {isFormOpen && (
            <form className="expense-form" onSubmit={handleSubmit}>
              <div className="expense-form-grid">
                <div className="record-input-field">
                  <label htmlFor="saleCustomerName">Customer name</label>
                  <input
                    autoComplete="name"
                    id="saleCustomerName"
                    maxLength={100}
                    onChange={(event) => setCustomerName(event.target.value)}
                    required
                    value={customerName}
                  />
                </div>
                <div className="record-input-field">
                  <label htmlFor="saleCustomerPhone">Customer number</label>
                  <input
                    autoComplete="tel"
                    id="saleCustomerPhone"
                    inputMode="tel"
                    maxLength={24}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    required
                    type="tel"
                    value={customerPhone}
                  />
                </div>
                {category === 'software' ? (
                  <>
                    <div className="record-input-field">
                      <label htmlFor="saleSoftwareName">Name</label>
                      <input
                        id="saleSoftwareName"
                        maxLength={140}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Software or subscription name"
                        required
                        value={name}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleDate">Date (DD/MM/YY)</label>
                      <input
                        id="saleDate"
                        lang="en-IN"
                        onChange={(event) => setDate(event.target.value)}
                        required
                        type="date"
                        value={date}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleEndDate">End date (DD/MM/YY, auto)</label>
                      <input id="saleEndDate" readOnly type="text" value={formatDate(endDate)} />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleTotalAmount">Total amount (₹)</label>
                      <input
                        id="saleTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="salePaidAmount">Paid amount (₹)</label>
                      <input
                        id="salePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleDues">Dues (₹)</label>
                      <input
                        id="saleDues"
                        min="0"
                        onChange={(event) => setDues(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={dues}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="record-input-field">
                      <label htmlFor="saleSeries">Series</label>
                      <input
                        id="saleSeries"
                        maxLength={140}
                        onChange={(event) => setSeries(event.target.value)}
                        placeholder="Series or service name"
                        required
                        value={series}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleDate">Date (DD/MM/YY)</label>
                      <input
                        id="saleDate"
                        lang="en-IN"
                        onChange={(event) => setDate(event.target.value)}
                        required
                        type="date"
                        value={date}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleEndDate">End date (DD/MM/YY, auto)</label>
                      <input id="saleEndDate" readOnly type="text" value={formatDate(endDate)} />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleTotalAmount">Total amount (₹)</label>
                      <input
                        id="saleTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="salePaidAmount">Paid amount (₹)</label>
                      <input
                        id="salePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="saleStatus">Status</label>
                      <select
                        id="saleStatus"
                        onChange={(event) => {
                          const nextStatus = event.target.value
                          if (nextStatus === 'paid' || nextStatus === 'remaining') {
                            setStatus(nextStatus)
                          }
                        }}
                        value={status}
                      >
                        <option value="paid">Paid</option>
                        <option value="remaining">Remaining</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
              <p className="expense-form-hint">
                Customer details are required. {category === 'software'
                  ? 'Amounts and dues are entered manually.'
                  : 'Amounts and status are entered manually.'}
              </p>
              {notice && <p aria-live="polite" className="record-form-notice" role="status">{notice}</p>}
              <div className="expense-form-actions">
                <button className="record-cancel-button" onClick={closeForm} type="button">Cancel</button>
                <button className="record-save-button" type="submit">Save sale</button>
              </div>
            </form>
          )}

          {categorySales.length > 0 ? (
            <ul aria-label={`${categoryInfo.title} entries`} className="expense-entry-list">
              {categorySales.map((sale) => {
                const saleEndDate = getDateAfter30Days(sale.date)
                return (
                  <li className="expense-entry" key={sale.id}>
                    <div className="expense-entry-heading">
                      <div className="sale-customer-info">
                        <strong>{sale.customerName}</strong>
                        <a href={`tel:${sale.customerPhone.replace(/[^\d+]/g, '')}`}>{sale.customerPhone}</a>
                      </div>
                      <div className="sale-item-info">
                        <strong>{sale.category === 'software' ? sale.name : sale.series}</strong>
                        <div className="expense-entry-date-range">
                          <time dateTime={sale.date}>Start: {formatDate(sale.date)}</time>
                          <time dateTime={saleEndDate}>End: {formatDate(saleEndDate)}</time>
                        </div>
                      </div>
                    </div>
                    <dl className="expense-entry-values">
                      <div>
                        <dt>Total amount</dt>
                        <dd>{currencyFormatter.format(sale.totalAmount)}</dd>
                      </div>
                      <div>
                        <dt>Paid amount</dt>
                        <dd>{currencyFormatter.format(sale.paidAmount)}</dd>
                      </div>
                      {sale.category === 'software' ? (
                        <div>
                          <dt>Dues</dt>
                          <dd>{currencyFormatter.format(sale.dues)}</dd>
                        </div>
                      ) : (
                        <div>
                          <dt>Status</dt>
                          <dd>
                            <span className={`expense-status ${sale.status}`}>
                              {sale.status === 'paid' ? 'Paid' : 'Remaining'}
                            </span>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="agent-records-empty">
              <h3>No {categoryInfo.title.toLocaleLowerCase()} recorded</h3>
              <p>Add your first sale to start tracking this category.</p>
            </div>
          )}
          <p className="expense-storage-note">Sales are saved in this browser.</p>
        </section>
      </div>
    </main>
  )
}

export default SalesPage
