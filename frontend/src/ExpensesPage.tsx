import { useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import { formatDate, getDateAfter30Days } from './dates'
import {
  loadExpenses,
  saveExpenses,
  type ExpenseCategory,
  type ExpenseEntry,
  type ExpenseStatus,
} from './expenses'
import './AgentsPage.css'

const expenseCategories: Record<ExpenseCategory, { title: string; description: string }> = {
  software: {
    title: 'Software expenses',
    description: 'Track software subscriptions, licenses, and other software costs.',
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
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(loadExpenses)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [date, setDate] = useState(getLocalDateValue)
  const [name, setName] = useState('')
  const [series, setSeries] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [dues, setDues] = useState('')
  const [status, setStatus] = useState<ExpenseStatus>('remaining')
  const [notice, setNotice] = useState('')

  const categoryInfo = expenseCategories[category]
  const endDate = getDateAfter30Days(date)
  const categoryExpenses = expenses
    .filter((expense) => expense.category === category)
    .sort((left, right) => right.date.localeCompare(left.date))
  const total = categoryExpenses.reduce((sum, expense) => sum + expense.totalAmount, 0)

  function closeForm() {
    setIsFormOpen(false)
    setDate(getLocalDateValue())
    setName('')
    setSeries('')
    setTotalAmount('')
    setPaidAmount('')
    setDues('')
    setStatus('remaining')
    setNotice('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

    let nextExpense: ExpenseEntry
    if (category === 'software') {
      const trimmedName = name.trim()
      const numericDues = Number(dues)
      if (!trimmedName) {
        setNotice('Enter a name for this software expense.')
        return
      }
      if (!Number.isFinite(numericDues) || numericDues < 0) {
        setNotice('Enter valid dues of zero or greater.')
        return
      }

      nextExpense = {
        id: crypto.randomUUID(),
        category,
        date,
        name: trimmedName,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
        dues: numericDues,
      }
    } else {
      const trimmedSeries = series.trim()
      if (!trimmedSeries) {
        setNotice('Enter a series for this expense.')
        return
      }

      nextExpense = {
        id: crypto.randomUUID(),
        category,
        series: trimmedSeries,
        date,
        totalAmount: numericTotal,
        paidAmount: numericPaid,
        status,
      }
    }
    const nextExpenses = [nextExpense, ...expenses]

    try {
      saveExpenses(nextExpenses)
    } catch {
      setNotice('Unable to save this expense in your browser. Check your storage settings and try again.')
      return
    }

    setExpenses(nextExpenses)
    closeForm()
  }

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agents-content">
        <section aria-labelledby="expense-page-title" className="agents-welcome expense-welcome">
          <div>
            <p className="agents-eyebrow">EXPENSE TRACKING</p>
            <h1 id="expense-page-title">{categoryInfo.title}</h1>
            <p>{categoryInfo.description}</p>
          </div>
          <div aria-label={`Total amount ${currencyFormatter.format(total)}`} className="expense-total-card">
            <span>Total amount</span>
            <strong>{currencyFormatter.format(total)}</strong>
          </div>
        </section>

        <section aria-labelledby="expense-list-title" className="expense-panel">
          <div className="expense-panel-heading">
            <div>
              <p className="agents-eyebrow">EXPENSE HISTORY</p>
              <h2 id="expense-list-title">All entries</h2>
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
              {isFormOpen ? 'Close form' : 'Add expense'}
            </button>
          </div>

          {isFormOpen && (
            <form className="expense-form" onSubmit={handleSubmit}>
              <div className={`expense-form-grid ${category === 'software' ? 'software' : 'infrastructure'}`}>
                {category === 'software' ? (
                  <>
                    <div className="record-input-field">
                      <label htmlFor="expenseName">Name</label>
                      <input
                        id="expenseName"
                        maxLength={140}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Software or subscription name"
                        required
                        value={name}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseDate">Expense date (DD/MM/YY)</label>
                      <input
                        id="expenseDate"
                        lang="en-IN"
                        onChange={(event) => setDate(event.target.value)}
                        required
                        type="date"
                        value={date}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseEndDate">End date (DD/MM/YY, auto)</label>
                      <input id="expenseEndDate" readOnly type="text" value={formatDate(endDate)} />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseTotalAmount">Total amount (₹)</label>
                      <input
                        id="expenseTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expensePaidAmount">Paid amount (₹)</label>
                      <input
                        id="expensePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseDues">Dues (₹)</label>
                      <input
                        id="expenseDues"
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
                      <label htmlFor="expenseSeries">Series</label>
                      <input
                        id="expenseSeries"
                        maxLength={140}
                        onChange={(event) => setSeries(event.target.value)}
                        placeholder="Series or service name"
                        required
                        value={series}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseDate">Date (DD/MM/YY)</label>
                      <input
                        id="expenseDate"
                        lang="en-IN"
                        onChange={(event) => setDate(event.target.value)}
                        required
                        type="date"
                        value={date}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseEndDate">End date (DD/MM/YY, auto)</label>
                      <input id="expenseEndDate" readOnly type="text" value={formatDate(endDate)} />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseTotalAmount">Total amount (₹)</label>
                      <input
                        id="expenseTotalAmount"
                        min="0.01"
                        onChange={(event) => setTotalAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={totalAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expensePaidAmount">Paid amount (₹)</label>
                      <input
                        id="expensePaidAmount"
                        min="0"
                        onChange={(event) => setPaidAmount(event.target.value)}
                        required
                        step="0.01"
                        type="number"
                        value={paidAmount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="expenseStatus">Status</label>
                      <select
                        id="expenseStatus"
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
                Amounts and {category === 'software' ? 'dues' : 'status'} are entered manually.
              </p>
              {notice && <p aria-live="polite" className="record-form-notice" role="status">{notice}</p>}
              <div className="expense-form-actions">
                <button className="record-cancel-button" onClick={closeForm} type="button">Cancel</button>
                <button className="record-save-button" type="submit">Save expense</button>
              </div>
            </form>
          )}

          {categoryExpenses.length > 0 ? (
            <ul aria-label={`${categoryInfo.title} entries`} className="expense-entry-list">
              {categoryExpenses.map((expense) => {
                const endDate = getDateAfter30Days(expense.date)
                return (
                  <li className="expense-entry" key={expense.id}>
                    <div className="expense-entry-heading">
                      <div className="expense-entry-description">
                        <strong>{expense.category === 'software' ? expense.name : expense.series}</strong>
                        <div className="expense-entry-date-range">
                          <time dateTime={expense.date}>Start: {formatDate(expense.date)}</time>
                          <time dateTime={endDate}>End: {formatDate(endDate)}</time>
                        </div>
                      </div>
                    </div>
                    <dl className="expense-entry-values">
                      <div>
                        <dt>Total amount</dt>
                        <dd>{currencyFormatter.format(expense.totalAmount)}</dd>
                      </div>
                      <div>
                        <dt>Paid amount</dt>
                        <dd>{currencyFormatter.format(expense.paidAmount)}</dd>
                      </div>
                      {expense.category === 'software' ? (
                        <div>
                          <dt>Dues</dt>
                          <dd>{currencyFormatter.format(expense.dues)}</dd>
                        </div>
                      ) : (
                        <div>
                          <dt>Status</dt>
                          <dd>
                            <span className={`expense-status ${expense.status}`}>
                              {expense.status === 'paid' ? 'Paid' : 'Remaining'}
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
              <p>Add your first expense to start tracking this category.</p>
            </div>
          )}
          <p className="expense-storage-note">Expenses are saved in this browser.</p>
        </section>
      </div>
    </main>
  )
}

export default ExpensesPage
