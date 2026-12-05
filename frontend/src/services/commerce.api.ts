import type {
  ExpenseEntry,
  NewExpenseEntry,
} from '../expenses'
import type {
  NewSaleEntry,
  SaleEntry,
} from '../sales'
import { authenticatedApiFetch } from './auth.api'

type EntryGuard<T> = (value: unknown) => value is T

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonNegativeAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isBaseEntry(value: unknown): value is Record<string, unknown> {
  return isRecord(value)
    && typeof value.id === 'string'
    && ['software', 'vps', 'ip'].includes(String(value.category))
    && typeof value.date === 'string'
    && isNonNegativeAmount(value.totalAmount)
    && value.totalAmount > 0
    && isNonNegativeAmount(value.paidAmount)
}

function isSaleEntry(value: unknown): value is SaleEntry {
  if (
    !isBaseEntry(value)
    || typeof value.customerName !== 'string'
    || typeof value.customerPhone !== 'string'
  ) {
    return false
  }

  if (value.category === 'software') {
    return typeof value.name === 'string'
      && value.name.trim().length > 0
      && isNonNegativeAmount(value.dues)
  }

  return (value.category === 'vps' || value.category === 'ip')
    && typeof value.series === 'string'
    && value.series.trim().length > 0
    && (value.status === 'paid' || value.status === 'remaining')
}

function isExpenseEntry(value: unknown): value is ExpenseEntry {
  if (!isBaseEntry(value)) {
    return false
  }

  if (value.category === 'software') {
    return typeof value.name === 'string'
      && value.name.trim().length > 0
      && isNonNegativeAmount(value.dues)
  }

  return (value.category === 'vps' || value.category === 'ip')
    && typeof value.series === 'string'
    && value.series.trim().length > 0
    && (value.status === 'paid' || value.status === 'remaining')
}

async function readPayload(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (
    isRecord(payload)
    && isRecord(payload.error)
    && typeof payload.error.message === 'string'
  ) {
    return payload.error.message
  }

  return fallback
}

async function listEntries<T>(
  path: string,
  responseKey: string,
  isEntry: EntryGuard<T>,
  errorFallback: string,
): Promise<T[]> {
  const response = await authenticatedApiFetch(path)
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, errorFallback))
  }
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new Error('The server returned invalid record data.')
  }

  const entries = payload.data[responseKey]
  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    throw new Error('The server returned invalid record data.')
  }

  return entries
}

async function createEntry<T>(
  path: string,
  body: NewExpenseEntry | NewSaleEntry,
  responseKey: string,
  isEntry: EntryGuard<T>,
  errorFallback: string,
): Promise<T> {
  const response = await authenticatedApiFetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, errorFallback))
  }
  if (
    !isRecord(payload)
    || !isRecord(payload.data)
    || !isEntry(payload.data[responseKey])
  ) {
    throw new Error('The server returned invalid record data.')
  }

  return payload.data[responseKey]
}

async function updateEntry<T>(
  path: string,
  id: string,
  body: NewExpenseEntry | NewSaleEntry,
  responseKey: string,
  isEntry: EntryGuard<T>,
  errorFallback: string,
): Promise<T> {
  const response = await authenticatedApiFetch(
    `${path}/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, errorFallback))
  }
  if (
    !isRecord(payload)
    || !isRecord(payload.data)
    || !isEntry(payload.data[responseKey])
  ) {
    throw new Error('The server returned invalid record data.')
  }

  return payload.data[responseKey]
}

export function listSales(): Promise<SaleEntry[]> {
  return listEntries('/sales', 'sales', isSaleEntry, 'Unable to load sales.')
}

export function createSale(sale: NewSaleEntry): Promise<SaleEntry> {
  return createEntry('/sales', sale, 'sale', isSaleEntry, 'Unable to save this sale.')
}

export function updateSale(id: string, sale: NewSaleEntry): Promise<SaleEntry> {
  return updateEntry(
    '/sales',
    id,
    sale,
    'sale',
    isSaleEntry,
    'Unable to update this sale.',
  )
}

export function listExpenses(): Promise<ExpenseEntry[]> {
  return listEntries('/expenses', 'expenses', isExpenseEntry, 'Unable to load expenses.')
}

export function createExpense(expense: NewExpenseEntry): Promise<ExpenseEntry> {
  return createEntry(
    '/expenses',
    expense,
    'expense',
    isExpenseEntry,
    'Unable to save this expense.',
  )
}

export function updateExpense(
  id: string,
  expense: NewExpenseEntry,
): Promise<ExpenseEntry> {
  return updateEntry(
    '/expenses',
    id,
    expense,
    'expense',
    isExpenseEntry,
    'Unable to update this expense.',
  )
}
