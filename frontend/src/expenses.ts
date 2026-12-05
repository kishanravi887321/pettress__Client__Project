export type ExpenseCategory = 'software' | 'vps' | 'ip'
export type ExpenseStatus = 'paid' | 'remaining'

type ExpenseAmounts = {
  totalAmount: number
  paidAmount: number
}

export type SoftwareExpense = ExpenseAmounts & {
  id: string
  category: 'software'
  date: string
  name: string
  dues: number
}

export type InfrastructureExpense = ExpenseAmounts & {
  id: string
  category: 'vps' | 'ip'
  series: string
  date: string
  status: ExpenseStatus
}

export type ExpenseEntry = SoftwareExpense | InfrastructureExpense

type LegacyExpenseEntry = {
  id: string
  category: ExpenseCategory
  date: string
  description: string
  amount: number
}

const expenseStorageKey = 'train-info-expenses'

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return value === 'software' || value === 'vps' || value === 'ip'
}

function isExpenseStatus(value: unknown): value is ExpenseStatus {
  return value === 'paid' || value === 'remaining'
}

function isExpenseEntry(value: unknown): value is ExpenseEntry {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const validAmounts = 'totalAmount' in value
    && typeof value.totalAmount === 'number'
    && Number.isFinite(value.totalAmount)
    && value.totalAmount > 0
    && 'paidAmount' in value
    && typeof value.paidAmount === 'number'
    && Number.isFinite(value.paidAmount)
    && value.paidAmount >= 0

  if (
    !('id' in value)
    || typeof value.id !== 'string'
    || !('category' in value)
    || !isExpenseCategory(value.category)
    || !validAmounts
  ) {
    return false
  }

  if (value.category === 'software') {
    return 'name' in value
      && typeof value.name === 'string'
      && value.name.trim().length > 0
      && 'date' in value
      && typeof value.date === 'string'
      && 'dues' in value
      && typeof value.dues === 'number'
      && Number.isFinite(value.dues)
      && value.dues >= 0
  }

  return (value.category === 'vps' || value.category === 'ip')
    && 'series' in value
    && typeof value.series === 'string'
    && value.series.trim().length > 0
    && 'date' in value
    && typeof value.date === 'string'
    && 'status' in value
    && isExpenseStatus(value.status)
}

function isLegacyExpenseEntry(value: unknown): value is LegacyExpenseEntry {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  return 'id' in value
    && typeof value.id === 'string'
    && 'category' in value
    && isExpenseCategory(value.category)
    && 'date' in value
    && typeof value.date === 'string'
    && 'description' in value
    && typeof value.description === 'string'
    && value.description.trim().length > 0
    && 'amount' in value
    && typeof value.amount === 'number'
    && Number.isFinite(value.amount)
    && value.amount > 0
}

function migrateLegacyExpense(entry: LegacyExpenseEntry): ExpenseEntry {
  if (entry.category === 'software') {
    return {
      id: entry.id,
      category: 'software',
      date: entry.date,
      name: entry.description,
      totalAmount: entry.amount,
      paidAmount: entry.amount,
      dues: 0,
    }
  }

  return {
    id: entry.id,
    category: entry.category,
    series: entry.description,
    date: entry.date,
    totalAmount: entry.amount,
    paidAmount: entry.amount,
    status: 'paid',
  }
}

export function loadExpenses(): ExpenseEntry[] {
  const savedExpenses = localStorage.getItem(expenseStorageKey)

  if (savedExpenses === null) {
    return []
  }

  const parsedExpenses: unknown = JSON.parse(savedExpenses)
  if (!Array.isArray(parsedExpenses)) {
    throw new Error('Saved expense data is invalid. Clear the saved expense list and try again.')
  }

  const expenses = parsedExpenses.map((expense) => {
    if (isExpenseEntry(expense)) {
      return expense
    }
    if (isLegacyExpenseEntry(expense)) {
      return migrateLegacyExpense(expense)
    }
    throw new Error('Saved expense data is invalid. Clear the saved expense list and try again.')
  })

  saveExpenses(expenses)
  return expenses
}

export function saveExpenses(expenses: ExpenseEntry[]) {
  localStorage.setItem(expenseStorageKey, JSON.stringify(expenses))
}
