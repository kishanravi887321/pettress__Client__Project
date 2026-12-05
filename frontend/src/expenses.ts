export type ExpenseCategory = 'software' | 'vps' | 'ip'

export type ExpenseEntry = {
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

function isExpenseEntry(value: unknown): value is ExpenseEntry {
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
    && 'amount' in value
    && typeof value.amount === 'number'
    && Number.isFinite(value.amount)
    && value.amount > 0
}

export function loadExpenses(): ExpenseEntry[] {
  const savedExpenses = localStorage.getItem(expenseStorageKey)

  if (savedExpenses === null) {
    return []
  }

  const parsedExpenses: unknown = JSON.parse(savedExpenses)
  if (!Array.isArray(parsedExpenses) || !parsedExpenses.every(isExpenseEntry)) {
    throw new Error('Saved expense data is invalid. Clear the saved expense list and try again.')
  }

  return parsedExpenses
}

export function saveExpenses(expenses: ExpenseEntry[]) {
  localStorage.setItem(expenseStorageKey, JSON.stringify(expenses))
}
