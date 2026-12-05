import type { SaleStatus } from '../sales'

export function calculateCommerceFinancials(totalAmount: number, paidAmount: number) {
  const dues = Math.round(
    (Math.max(0, totalAmount - paidAmount) + Number.EPSILON) * 100,
  ) / 100

  return {
    dues,
    status: (dues === 0 ? 'paid' : 'remaining') satisfies SaleStatus,
  }
}
