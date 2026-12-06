import type { SaleStatus } from '../sales'

export function calculateCommerceFinancials(
  actualAmount: number,
  paidAmount: number,
  costAmount: number | null,
) {
  const amountDue = costAmount ?? actualAmount
  const dues = Math.round(
    (Math.max(0, amountDue - paidAmount) + Number.EPSILON) * 100,
  ) / 100

  return {
    dues,
    status: (dues === 0 ? 'paid' : 'remaining') satisfies SaleStatus,
    profit: costAmount !== null && paidAmount === costAmount
      ? Math.round((paidAmount - actualAmount + Number.EPSILON) * 100) / 100
      : null,
  }
}
