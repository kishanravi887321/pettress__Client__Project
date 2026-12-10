import type {
  ExpenseEntry,
  NewExpenseEntry,
} from '../expenses'
import type {
  NewSaleEntry,
  SaleCategory,
  SaleEntry,
} from '../sales'
import type { ExpenseCategory } from '../expenses'
import { authenticatedApiFetch } from './auth.api'

type EntryGuard<T> = (value: unknown) => value is T

export type CommerceSummary = {
  totalRecords: number
  totalAmount: number
  totalCostAmount: number
  paidAmount: number
  totalDues: number
  dueRecords: number
  totalProfit: number
}

export type CommerceSummaryOptions = {
  category?: SaleCategory | ExpenseCategory
  startDate?: string
  endDate?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNonNegativeAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isBaseEntry(
  value: unknown,
  amountField: 'actualAmount' | 'totalAmount',
): value is Record<string, unknown> {
  return isRecord(value)
    && typeof value.id === 'string'
    && ['software', 'vps', 'ip'].includes(String(value.category))
    && typeof value.date === 'string'
    && isNonNegativeAmount(value[amountField])
    && value[amountField] > 0
    && isNonNegativeAmount(value.paidAmount)
}

function isSaleEntry(value: unknown): value is SaleEntry {
  if (
    !isBaseEntry(value, 'actualAmount')
    || typeof value.customerName !== 'string'
    || typeof value.customerPhone !== 'string'
    || !isNonNegativeAmount(value.dues)
    || !(value.costAmount === null || isNonNegativeAmount(value.costAmount))
    || !(value.profit === null || (
      typeof value.profit === 'number' && Number.isFinite(value.profit)
    ))
    || (value.status !== 'paid' && value.status !== 'remaining')
  ) {
    return false
  }

  if (value.category === 'software') {
    return typeof value.name === 'string'
      && value.name.trim().length > 0
  }

  return (value.category === 'vps' || value.category === 'ip')
    && typeof value.series === 'string'
    && value.series.trim().length > 0
}

function isExpenseEntry(value: unknown): value is ExpenseEntry {
  if (
    !isBaseEntry(value, 'totalAmount')
    || !isNonNegativeAmount(value.dues)
    || (value.status !== 'paid' && value.status !== 'remaining')
  ) {
    return false
  }

  if (value.category === 'software') {
    return typeof value.name === 'string'
      && value.name.trim().length > 0
  }

  return (value.category === 'vps' || value.category === 'ip')
    && typeof value.series === 'string'
    && value.series.trim().length > 0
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

function isCommerceSummary(value: unknown): value is CommerceSummary {
  return isRecord(value)
    && typeof value.totalRecords === 'number'
    && Number.isInteger(value.totalRecords)
    && typeof value.totalAmount === 'number'
    && Number.isFinite(value.totalAmount)
    && typeof value.totalCostAmount === 'number'
    && Number.isFinite(value.totalCostAmount)
    && typeof value.paidAmount === 'number'
    && Number.isFinite(value.paidAmount)
    && typeof value.totalDues === 'number'
    && Number.isFinite(value.totalDues)
    && typeof value.dueRecords === 'number'
    && Number.isInteger(value.dueRecords)
    && typeof value.totalProfit === 'number'
    && Number.isFinite(value.totalProfit)
}

async function getCommerceSummary(
  path: string,
  options: CommerceSummaryOptions = {},
): Promise<CommerceSummary> {
  const searchParams = new URLSearchParams()
  if (options.category) searchParams.set('category', options.category)
  if (options.startDate) searchParams.set('startDate', options.startDate)
  if (options.endDate) searchParams.set('endDate', options.endDate)
  const queryString = searchParams.toString()
  const query = queryString ? `?${queryString}` : ''
  const response = await authenticatedApiFetch(`${path}/summary${query}`)
  const payload = await readPayload(response)

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, 'Unable to load financial summary.'))
  }
  if (!isRecord(payload) || !isRecord(payload.data) || !isCommerceSummary(payload.data.summary)) {
    throw new Error('The server returned invalid financial summary data.')
  }

  return payload.data.summary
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

async function deleteEntry(
  path: string,
  id: string,
  errorFallback: string,
): Promise<void> {
  const response = await authenticatedApiFetch(
    `${path}/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )

  if (!response.ok) {
    const payload = await readPayload(response)
    throw new Error(getErrorMessage(payload, errorFallback))
  }
}

export function listSales(): Promise<SaleEntry[]> {
  return listEntries('/sales', 'sales', isSaleEntry, 'Unable to load sales.')
}

export function getSalesSummary(
  options?: CommerceSummaryOptions,
): Promise<CommerceSummary> {
  return getCommerceSummary('/sales', options)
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

export function deleteSale(id: string): Promise<void> {
  return deleteEntry('/sales', id, 'Unable to delete this sale.')
}

export function listExpenses(): Promise<ExpenseEntry[]> {
  return listEntries('/expenses', 'expenses', isExpenseEntry, 'Unable to load expenses.')
}

export function getExpensesSummary(
  options?: CommerceSummaryOptions,
): Promise<CommerceSummary> {
  return getCommerceSummary('/expenses', options)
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

export function deleteExpense(id: string): Promise<void> {
  return deleteEntry('/expenses', id, 'Unable to delete this expense.')
}
