import { useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import { loadExpenses, saveExpenses, type ExpenseCategory, type ExpenseEntry } from './expenses'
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

function formatExpenseDate(value: string) {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function ExpensesPage() {
  const { category: categoryParam } = useParams()
  const category = isExpenseCategory(categoryParam) ? categoryParam : null
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(loadExpenses)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [date, setDate] = useState(getLocalDateValue)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [notice, setNotice] = useState('')

  if (!category) {
    return <Navigate replace to="/dashboard" />
  }

  const categoryInfo = expenseCategories[category]
  const categoryExpenses = expenses
    .filter((expense) => expense.category === category)
    .sort((left, right) => right.date.localeCompare(left.date))
  const total = categoryExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  function closeForm() {
    setIsFormOpen(false)
    setDate(getLocalDateValue())
    setDescription('')
    setAmount('')
    setNotice('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!category) {
      return
    }

    const numericAmount = Number(amount)
    const trimmedDescription = description.trim()
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setNotice('Enter an expense amount greater than zero.')
      return
    }
    if (!trimmedDescription) {
      setNotice('Enter a description for this expense.')
      return
    }

    const nextExpense: ExpenseEntry = {
      id: crypto.randomUUID(),
      category,
      date,
      description: trimmedDescription,
      amount: numericAmount,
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
          <div aria-label={`Total recorded ${currencyFormatter.format(total)}`} className="expense-total-card">
            <span>Total recorded</span>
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
              <div className="expense-form-grid">
                <div className="record-input-field">
                  <label htmlFor="expenseDate">Expense date</label>
                  <input
                    id="expenseDate"
                    onChange={(event) => setDate(event.target.value)}
                    required
                    type="date"
                    value={date}
                  />
                </div>
                <div className="record-input-field">
                  <label htmlFor="expenseAmount">Amount (₹)</label>
                  <input
                    id="expenseAmount"
                    min="0.01"
                    onChange={(event) => setAmount(event.target.value)}
                    required
                    step="0.01"
                    type="number"
                    value={amount}
                  />
                </div>
                <div className="record-input-field expense-description-field">
                  <label htmlFor="expenseDescription">Description</label>
                  <input
                    id="expenseDescription"
                    maxLength={140}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Subscription, hosting plan, or expense details"
                    required
                    value={description}
                  />
                </div>
              </div>
              {notice && <p aria-live="polite" className="record-form-notice" role="status">{notice}</p>}
              <div className="expense-form-actions">
                <button className="record-cancel-button" onClick={closeForm} type="button">Cancel</button>
                <button className="record-save-button" type="submit">Save expense</button>
              </div>
            </form>
          )}

          {categoryExpenses.length > 0 ? (
            <ul aria-label={`${categoryInfo.title} entries`} className="expense-entry-list">
              {categoryExpenses.map((expense) => (
                <li className="expense-entry" key={expense.id}>
                  <div className="expense-entry-description">
                    <strong>{expense.description}</strong>
                    <time dateTime={expense.date}>{formatExpenseDate(expense.date)}</time>
                  </div>
                  <strong className="expense-entry-amount">{currencyFormatter.format(expense.amount)}</strong>
                </li>
              ))}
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
