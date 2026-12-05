import type { AgentRecord } from '../agents'

type JourneyFinancialInputs = Pick<
  AgentRecord,
  'farePrice' | 'totalAmount' | 'paymentReceived'
>

type JourneyFinancialCalculations = Pick<
  AgentRecord,
  'remainingDues' | 'profit' | 'paymentStatus'
>

function roundCurrencyAmount(amount: number) {
  return Math.round((amount + Number.EPSILON) * 100) / 100
}

export function calculateJourneyFinancials({
  farePrice,
  totalAmount,
  paymentReceived,
}: JourneyFinancialInputs): JourneyFinancialCalculations {
  const remainingDues = roundCurrencyAmount(totalAmount - paymentReceived)

  return {
    remainingDues,
    profit: roundCurrencyAmount(totalAmount - farePrice),
    paymentStatus: remainingDues === 0 ? 'paid' : 'remaining',
  }
}
