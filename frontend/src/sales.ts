export type SaleCategory = 'software' | 'vps' | 'ip'
export type SaleStatus = 'paid' | 'remaining'

type SaleAmounts = {
  totalAmount: number
  paidAmount: number
}

type CustomerDetails = {
  customerName: string
  customerPhone: string
}

export type SoftwareSale = SaleAmounts & CustomerDetails & {
  id: string
  category: 'software'
  date: string
  name: string
  dues: number
}

export type InfrastructureSale = SaleAmounts & CustomerDetails & {
  id: string
  category: 'vps' | 'ip'
  series: string
  date: string
  status: SaleStatus
}

export type SaleEntry = SoftwareSale | InfrastructureSale

const salesStorageKey = 'train-info-sales'

function isSaleCategory(value: unknown): value is SaleCategory {
  return value === 'software' || value === 'vps' || value === 'ip'
}

function isSaleStatus(value: unknown): value is SaleStatus {
  return value === 'paid' || value === 'remaining'
}

function isSaleEntry(value: unknown): value is SaleEntry {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  if (
    !('id' in value)
    || typeof value.id !== 'string'
    || !('category' in value)
    || !isSaleCategory(value.category)
    || !('customerName' in value)
    || typeof value.customerName !== 'string'
    || !('customerPhone' in value)
    || typeof value.customerPhone !== 'string'
    || !('totalAmount' in value)
    || typeof value.totalAmount !== 'number'
    || !Number.isFinite(value.totalAmount)
    || value.totalAmount <= 0
    || !('paidAmount' in value)
    || typeof value.paidAmount !== 'number'
    || !Number.isFinite(value.paidAmount)
    || value.paidAmount < 0
    || !('date' in value)
    || typeof value.date !== 'string'
  ) {
    return false
  }

  if (value.category === 'software') {
    return 'name' in value
      && typeof value.name === 'string'
      && value.name.trim().length > 0
      && 'dues' in value
      && typeof value.dues === 'number'
      && Number.isFinite(value.dues)
      && value.dues >= 0
  }

  return (value.category === 'vps' || value.category === 'ip')
    && 'series' in value
    && typeof value.series === 'string'
    && value.series.trim().length > 0
    && 'status' in value
    && isSaleStatus(value.status)
}

export function loadSales(): SaleEntry[] {
  const savedSales = localStorage.getItem(salesStorageKey)

  if (savedSales === null) {
    return []
  }

  const parsedSales: unknown = JSON.parse(savedSales)
  if (!Array.isArray(parsedSales) || !parsedSales.every(isSaleEntry)) {
    throw new Error('Saved sales data is invalid. Clear the saved sales list and try again.')
  }

  return parsedSales
}

export function saveSales(sales: SaleEntry[]) {
  localStorage.setItem(salesStorageKey, JSON.stringify(sales))
}
