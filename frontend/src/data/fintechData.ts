import { loadAgents } from '../agents'
import { loadExpenses } from '../expenses'
import { loadSales } from '../sales'

export type TimeframeKey = '7D' | '30D' | '90D' | '12M'
export type ChannelFilter = 'all' | 'rail' | 'software' | 'vps' | 'ip'
export type TransactionStatus = 'paid' | 'remaining' | 'processing'
export type TransactionType = 'inflow' | 'outflow'

export type RevenueBarPoint = {
  label: string
  revenue: number
  target: number
  expenses: number
  profit: number
  isPeak?: boolean
}

export type CashflowPoint = {
  period: string
  inflow: number
  outflow: number
  netMargin: number
}

export type CustomerGrowthPoint = {
  period: string
  newCustomers: number
  returningCustomers: number
  activeAgents: number
}

export type RetentionCohortPoint = {
  month: string
  retained: number
  expanded: number
  benchmark: number
}

export type FunnelStage = {
  id: string
  stage: string
  count: number
  amount: number
  conversionRate: number
  dropOffRate: number
  color: string
}

export type PaymentMethodShare = {
  method: string
  share: number
  volume: number
  color: string
}

export type FintechTransaction = {
  id: string
  reference: string
  counterparty: string
  subtitle: string
  category: Exclude<ChannelFilter, 'all'>
  type: TransactionType
  date: string
  amount: number
  paidAmount: number
  dues: number
  method: 'UPI' | 'Bank transfer' | 'Card' | 'Cash' | 'Other'
  status: TransactionStatus
  source: 'demo' | 'agent' | 'sale' | 'expense'
}

export const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export function formatCurrency(value: number): string {
  return inrFormatter.format(value)
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)}Cr`
  }
  if (abs >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`
  }
  if (abs >= 1000) {
    return `₹${(value / 1000).toFixed(1)}K`
  }
  return `₹${Math.round(value)}`
}

export const revenueBarsByTimeframe: Record<TimeframeKey, RevenueBarPoint[]> = {
  '7D': [
    { label: 'Sun', revenue: 142000, target: 190000, expenses: 78000, profit: 64000 },
    { label: 'Mon', revenue: 248000, target: 260000, expenses: 132000, profit: 116000 },
    { label: 'Tue', revenue: 214000, target: 280000, expenses: 118000, profit: 96000 },
    { label: 'Wed', revenue: 318000, target: 320000, expenses: 161000, profit: 157000, isPeak: true },
    { label: 'Thu', revenue: 264000, target: 295000, expenses: 141000, profit: 123000 },
    { label: 'Fri', revenue: 289000, target: 300000, expenses: 149000, profit: 140000 },
    { label: 'Sat', revenue: 186000, target: 240000, expenses: 98000, profit: 88000 },
  ],
  '30D': [
    { label: 'W1', revenue: 412000, target: 460000, expenses: 224000, profit: 188000 },
    { label: 'W2', revenue: 486000, target: 500000, expenses: 251000, profit: 235000 },
    { label: 'W3', revenue: 445000, target: 510000, expenses: 238000, profit: 207000 },
    { label: 'W4', revenue: 572000, target: 560000, expenses: 279000, profit: 293000, isPeak: true },
    { label: 'W5', revenue: 528000, target: 580000, expenses: 262000, profit: 266000 },
    { label: 'W6', revenue: 604000, target: 615000, expenses: 294000, profit: 310000 },
  ],
  '90D': [
    { label: 'Jul', revenue: 1180000, target: 1320000, expenses: 642000, profit: 538000 },
    { label: 'Aug', revenue: 1340000, target: 1450000, expenses: 710000, profit: 630000 },
    { label: 'Sep', revenue: 1290000, target: 1480000, expenses: 688000, profit: 602000 },
    { label: 'Oct', revenue: 1580000, target: 1600000, expenses: 794000, profit: 786000, isPeak: true },
    { label: 'Nov', revenue: 1690000, target: 1750000, expenses: 836000, profit: 854000 },
    { label: 'Dec', revenue: 1842000, target: 1920000, expenses: 889000, profit: 953000 },
  ],
  '12M': [
    { label: 'Jan', revenue: 940000, target: 1080000, expenses: 540000, profit: 400000 },
    { label: 'Mar', revenue: 1120000, target: 1200000, expenses: 610000, profit: 510000 },
    { label: 'May', revenue: 1260000, target: 1350000, expenses: 675000, profit: 585000 },
    { label: 'Jul', revenue: 1380000, target: 1480000, expenses: 720000, profit: 660000 },
    { label: 'Sep', revenue: 1540000, target: 1620000, expenses: 790000, profit: 750000 },
    { label: 'Nov', revenue: 1760000, target: 1800000, expenses: 860000, profit: 900000 },
    { label: 'Dec', revenue: 1842000, target: 1920000, expenses: 889000, profit: 953000, isPeak: true },
  ],
}

export const cashflowSeriesByTimeframe: Record<TimeframeKey, CashflowPoint[]> = {
  '7D': [
    { period: 'Mon', inflow: 248, outflow: 132, netMargin: 116 },
    { period: 'Tue', inflow: 214, outflow: 118, netMargin: 96 },
    { period: 'Wed', inflow: 318, outflow: 161, netMargin: 157 },
    { period: 'Thu', inflow: 264, outflow: 141, netMargin: 123 },
    { period: 'Fri', inflow: 289, outflow: 149, netMargin: 140 },
    { period: 'Sat', inflow: 186, outflow: 98, netMargin: 88 },
    { period: 'Sun', inflow: 204, outflow: 105, netMargin: 99 },
  ],
  '30D': [
    { period: '01 Dec', inflow: 390, outflow: 210, netMargin: 180 },
    { period: '06 Dec', inflow: 455, outflow: 238, netMargin: 217 },
    { period: '12 Dec', inflow: 428, outflow: 229, netMargin: 199 },
    { period: '18 Dec', inflow: 540, outflow: 268, netMargin: 272 },
    { period: '24 Dec', inflow: 582, outflow: 282, netMargin: 300 },
    { period: '30 Dec', inflow: 618, outflow: 296, netMargin: 322 },
  ],
  '90D': [
    { period: 'Jul', inflow: 1180, outflow: 642, netMargin: 538 },
    { period: 'Aug', inflow: 1340, outflow: 710, netMargin: 630 },
    { period: 'Sep', inflow: 1290, outflow: 688, netMargin: 602 },
    { period: 'Oct', inflow: 1580, outflow: 794, netMargin: 786 },
    { period: 'Nov', inflow: 1690, outflow: 836, netMargin: 854 },
    { period: 'Dec', inflow: 1842, outflow: 889, netMargin: 953 },
  ],
  '12M': [
    { period: 'Q1', inflow: 3120, outflow: 1740, netMargin: 1380 },
    { period: 'Q2', inflow: 3780, outflow: 2010, netMargin: 1770 },
    { period: 'Q3', inflow: 4210, outflow: 2190, netMargin: 2020 },
    { period: 'Q4', inflow: 5112, outflow: 2519, netMargin: 2593 },
  ],
}

export const customerGrowthData: Record<TimeframeKey, CustomerGrowthPoint[]> = {
  '7D': [
    { period: 'Mon', newCustomers: 24, returningCustomers: 92, activeAgents: 38 },
    { period: 'Tue', newCustomers: 31, returningCustomers: 98, activeAgents: 41 },
    { period: 'Wed', newCustomers: 42, returningCustomers: 114, activeAgents: 46 },
    { period: 'Thu', newCustomers: 36, returningCustomers: 109, activeAgents: 44 },
    { period: 'Fri', newCustomers: 48, returningCustomers: 126, activeAgents: 49 },
    { period: 'Sat', newCustomers: 29, returningCustomers: 104, activeAgents: 42 },
    { period: 'Sun', newCustomers: 21, returningCustomers: 89, activeAgents: 37 },
  ],
  '30D': [
    { period: 'W1', newCustomers: 142, returningCustomers: 490, activeAgents: 44 },
    { period: 'W2', newCustomers: 168, returningCustomers: 535, activeAgents: 47 },
    { period: 'W3', newCustomers: 184, returningCustomers: 562, activeAgents: 49 },
    { period: 'W4', newCustomers: 219, returningCustomers: 618, activeAgents: 54 },
  ],
  '90D': [
    { period: 'Oct', newCustomers: 462, returningCustomers: 1380, activeAgents: 48 },
    { period: 'Nov', newCustomers: 528, returningCustomers: 1540, activeAgents: 52 },
    { period: 'Dec', newCustomers: 614, returningCustomers: 1720, activeAgents: 58 },
  ],
  '12M': [
    { period: 'Q1', newCustomers: 980, returningCustomers: 2840, activeAgents: 39 },
    { period: 'Q2', newCustomers: 1240, returningCustomers: 3320, activeAgents: 44 },
    { period: 'Q3', newCustomers: 1490, returningCustomers: 3910, activeAgents: 51 },
    { period: 'Q4', newCustomers: 1820, returningCustomers: 4640, activeAgents: 58 },
  ],
}

export const retentionCohorts: RetentionCohortPoint[] = [
  { month: 'M1', retained: 96, expanded: 12, benchmark: 88 },
  { month: 'M2', retained: 91, expanded: 15, benchmark: 84 },
  { month: 'M3', retained: 87, expanded: 18, benchmark: 79 },
  { month: 'M4', retained: 84, expanded: 21, benchmark: 75 },
  { month: 'M5', retained: 81, expanded: 24, benchmark: 72 },
  { month: 'M6', retained: 79, expanded: 26, benchmark: 70 },
]

export const paymentFunnelStages: FunnelStage[] = [
  {
    id: 'initiated',
    stage: 'Invoices & PNRs Initiated',
    count: 1840,
    amount: 2410000,
    conversionRate: 100,
    dropOffRate: 0,
    color: '#1B47DB',
  },
  {
    id: 'authorized',
    stage: 'Payment Authorized',
    count: 1612,
    amount: 2145000,
    conversionRate: 87.6,
    dropOffRate: 12.4,
    color: '#6997E4',
  },
  {
    id: 'settled',
    stage: 'Settled to Ledger',
    count: 1468,
    amount: 1942000,
    conversionRate: 91.1,
    dropOffRate: 8.9,
    color: '#94B5E3',
  },
  {
    id: 'reconciled',
    stage: 'Fully Reconciled',
    count: 1354,
    amount: 1842650,
    conversionRate: 92.2,
    dropOffRate: 7.8,
    color: '#C6C3D7',
  },
]

export const paymentMethodSplit: PaymentMethodShare[] = [
  { method: 'UPI Instant', share: 48, volume: 884472, color: '#1B47DB' },
  { method: 'Bank Transfer', share: 27, volume: 497515, color: '#6997E4' },
  { method: 'Corporate Card', share: 16, volume: 294824, color: '#94B5E3' },
  { method: 'Cash / Counter', share: 9, volume: 165839, color: '#B26552' },
]

export const baseDemoTransactions: FintechTransaction[] = [
  {
    id: 'txn-9048',
    reference: 'INV-2026-9048',
    counterparty: 'Aarav Sharma · Rail Desk',
    subtitle: 'Tatkal Batch · Mumbai Central → Ahmedabad',
    category: 'rail',
    type: 'inflow',
    date: '2026-12-05',
    amount: 42800,
    paidAmount: 42800,
    dues: 0,
    method: 'UPI',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9047',
    reference: 'SUB-2026-4412',
    counterparty: 'Nexus Automation Suite',
    subtitle: 'Annual Enterprise License · 12 Seats',
    category: 'software',
    type: 'inflow',
    date: '2026-12-05',
    amount: 68500,
    paidAmount: 50000,
    dues: 18500,
    method: 'Bank transfer',
    status: 'remaining',
    source: 'demo',
  },
  {
    id: 'txn-9046',
    reference: 'VPS-IND-881',
    counterparty: 'Mumbai Cloud Node Cluster',
    subtitle: 'Series EPYC-64 · Dedicated Compute',
    category: 'vps',
    type: 'outflow',
    date: '2026-12-04',
    amount: 24900,
    paidAmount: 24900,
    dues: 0,
    method: 'Card',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9045',
    reference: 'IP-POOL-309',
    counterparty: 'MetroGrid Residential /24',
    subtitle: 'Static IPv4 Pool · Delhi NCR Edge',
    category: 'ip',
    type: 'inflow',
    date: '2026-12-04',
    amount: 34200,
    paidAmount: 34200,
    dues: 0,
    method: 'UPI',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9044',
    reference: 'PNR-4829104',
    counterparty: 'Meera Iyer · Southern Corridor',
    subtitle: 'General Opening · Bengaluru → Chennai',
    category: 'rail',
    type: 'inflow',
    date: '2026-12-03',
    amount: 19650,
    paidAmount: 14000,
    dues: 5650,
    method: 'Bank transfer',
    status: 'remaining',
    source: 'demo',
  },
  {
    id: 'txn-9043',
    reference: 'VPS-SGP-214',
    counterparty: 'Vortex Cloud Singapore',
    subtitle: 'Series NVMe-32 · Auto-Failover Tier',
    category: 'vps',
    type: 'inflow',
    date: '2026-12-03',
    amount: 51400,
    paidAmount: 51400,
    dues: 0,
    method: 'Card',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9042',
    reference: 'EXP-SOFT-119',
    counterparty: 'Razorpay Settlement Gateway',
    subtitle: 'Monthly API & Webhook Metering Fee',
    category: 'software',
    type: 'outflow',
    date: '2026-12-02',
    amount: 14200,
    paidAmount: 14200,
    dues: 0,
    method: 'Bank transfer',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9041',
    reference: 'IP-ASN-772',
    counterparty: 'Kabir Patel · Infra Reseller',
    subtitle: 'Series 103.88.x.x · High-Throughput Proxy',
    category: 'ip',
    type: 'inflow',
    date: '2026-12-01',
    amount: 29800,
    paidAmount: 18000,
    dues: 11800,
    method: 'UPI',
    status: 'processing',
    source: 'demo',
  },
  {
    id: 'txn-9040',
    reference: 'PNR-8821094',
    counterparty: 'Rohan Deshmukh · VIP Desk',
    subtitle: 'Premium Tatkal · Pune → New Delhi',
    category: 'rail',
    type: 'inflow',
    date: '2026-11-30',
    amount: 36400,
    paidAmount: 36400,
    dues: 0,
    method: 'Cash',
    status: 'paid',
    source: 'demo',
  },
  {
    id: 'txn-9039',
    reference: 'SUB-2026-4398',
    counterparty: 'Vanshika Travels & Ops',
    subtitle: 'RailSync Pro CRM · Quarterly Renewal',
    category: 'software',
    type: 'inflow',
    date: '2026-11-29',
    amount: 45000,
    paidAmount: 45000,
    dues: 0,
    method: 'UPI',
    status: 'paid',
    source: 'demo',
  },
]

export function buildCombinedTransactions(): FintechTransaction[] {
  const combined: FintechTransaction[] = []

  try {
    const agents = loadAgents()
    for (const agent of agents) {
      for (const rec of agent.records) {
        combined.push({
          id: `agent-rec-${rec.id}`,
          reference: rec.pnr,
          counterparty: agent.name,
          subtitle: `${rec.quota} · ${rec.from} → ${rec.to}`,
          category: 'rail',
          type: 'inflow',
          date: rec.journeyDate,
          amount: rec.totalAmount,
          paidAmount: rec.paymentReceived,
          dues: rec.remainingDues,
          method: rec.paymentMethod,
          status: rec.paymentStatus,
          source: 'agent',
        })
      }
    }
  } catch {
    // Ignore invalid browser state and fall back cleanly
  }

  try {
    const sales = loadSales()
    for (const sale of sales) {
      const dues =
        sale.category === 'software'
          ? sale.dues
          : Math.max(0, sale.totalAmount - sale.paidAmount)
      combined.push({
        id: `sale-${sale.id}`,
        reference: sale.category === 'software' ? sale.name : sale.series,
        counterparty: sale.customerName,
        subtitle: `${sale.category.toUpperCase()} Sale · ${sale.customerPhone}`,
        category: sale.category,
        type: 'inflow',
        date: sale.date,
        amount: sale.totalAmount,
        paidAmount: sale.paidAmount,
        dues,
        method: 'UPI',
        status: dues > 0 ? 'remaining' : 'paid',
        source: 'sale',
      })
    }
  } catch {
    // Ignore invalid browser state
  }

  try {
    const expenses = loadExpenses()
    for (const exp of expenses) {
      const dues =
        exp.category === 'software'
          ? exp.dues
          : Math.max(0, exp.totalAmount - exp.paidAmount)
      combined.push({
        id: `exp-${exp.id}`,
        reference: exp.category === 'software' ? exp.name : exp.series,
        counterparty: `${exp.category.toUpperCase()} Vendor`,
        subtitle: `Operating Expense · ${exp.category.toUpperCase()}`,
        category: exp.category,
        type: 'outflow',
        date: exp.date,
        amount: exp.totalAmount,
        paidAmount: exp.paidAmount,
        dues,
        method: 'Bank transfer',
        status: dues > 0 ? 'remaining' : 'paid',
        source: 'expense',
      })
    }
  } catch {
    // Ignore invalid browser state
  }

  return [...combined, ...baseDemoTransactions].sort((a, b) =>
    b.date.localeCompare(a.date),
  )
}

