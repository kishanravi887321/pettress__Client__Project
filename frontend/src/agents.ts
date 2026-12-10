export type PaymentMethod = 'Cash' | 'UPI' | 'Bank transfer' | 'Card' | 'Other'
export type PaymentStatus = 'paid' | 'remaining'
export type JourneyQuota = 'Tatkal' | 'Premium Tatkal' | 'General (Opening)' | 'Counter' | 'VIP'

export const bookingTypeLabels: Record<JourneyQuota, string> = {
  Tatkal: 'Urgent',
  'Premium Tatkal': 'Priority',
  'General (Opening)': 'Standard',
  Counter: 'Counter',
  VIP: 'VIP',
}

export type AgentRecord = {
  id: string
  bookingDate: string
  pnr: string
  from: string
  to: string
  passengerCount: number
  quota: JourneyQuota
  farePrice: number
  totalAmount: number
  paymentReceived: number
  remainingDues: number
  profit: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
}

export type NewAgentRecord = Omit<AgentRecord, 'id'>

export type Agent = {
  id: string
  name: string
  phone: string
  records: AgentRecord[]
}

export type AgentSummary = {
  id: string
  name: string
  phone: string
  totalRecords: number
  totalVolume: number
  totalDues: number
  totalProfit: number
}

export type AgentRecordPage = {
  records: AgentRecord[]
  page: number
  pageSize: number
  totalRecords: number
  totalPages: number
}
