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
  status: ExpenseStatus
}

export type InfrastructureExpense = ExpenseAmounts & {
  id: string
  category: 'vps' | 'ip'
  series: string
  date: string
  dues: number
  status: ExpenseStatus
}

export type ExpenseEntry = SoftwareExpense | InfrastructureExpense
export type NewExpenseEntry =
  | Omit<SoftwareExpense, 'id' | 'dues' | 'status'>
  | Omit<InfrastructureExpense, 'id' | 'dues' | 'status'>
