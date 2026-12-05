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
export type NewSaleEntry = Omit<SoftwareSale, 'id'> | Omit<InfrastructureSale, 'id'>
