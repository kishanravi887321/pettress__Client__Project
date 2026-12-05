import React from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Wallet } from 'lucide-react'
import {
  cashflowSeriesByTimeframe,
  customerGrowthData,
  formatCompactCurrency,
  formatCurrency,
  paymentFunnelStages,
  paymentMethodSplit,
  retentionCohorts,
  revenueBarsByTimeframe,
} from './data/fintechData'

const h = React.createElement

/**
 * Archived Analytics Graphs & Visual Widgets (for future use).
 * Includes:
 * 1. RevenueAnalyticsChart (Pill bars + diagonal-hatched target capacity)
 * 2. CashflowVelocityChart (Inflow vs Outflow Recharts AreaChart)
 * 3. CustomerGrowthChart (New vs Returning stacked BarChart)
 * 4. RetentionGaugeCard (94.2% semicircular SVG gauge + 6-month cohort strip)
 * 5. PaymentFunnelCard (4-stage conversion funnel + payment rail mix)
 */

export function RevenueAnalyticsChart({
  timeframe = '30D',
  barMetric = 'revenue',
  onChangeMetric,
}) {
  const revenueBars = revenueBarsByTimeframe[timeframe]

  return h(
    'article',
    {
      className:
        'rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-7',
    },
    h(
      'div',
      { className: 'flex flex-wrap items-center justify-between gap-3' },
      h(
        'div',
        null,
        h(
          'h2',
          { className: 'text-lg font-bold tracking-tight text-[#232E32]' },
          'Revenue Analytics',
        ),
        h(
          'p',
          { className: 'text-xs text-[#232E32]/55' },
          `Actual vs projected benchmark (${timeframe} window)`,
        ),
      ),
      h(
        'div',
        { className: 'flex rounded-full bg-[#EBEBEC]/75 p-1' },
        h(
          'button',
          {
            type: 'button',
            onClick: () => onChangeMetric?.('revenue'),
            className: `rounded-full px-3 py-1 text-xs font-semibold transition-all ${
              barMetric === 'revenue'
                ? 'bg-[#1B47DB] text-white shadow-sm'
                : 'text-[#232E32]/65 hover:text-[#232E32]'
            }`,
          },
          'Revenue',
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => onChangeMetric?.('profit'),
            className: `rounded-full px-3 py-1 text-xs font-semibold transition-all ${
              barMetric === 'profit'
                ? 'bg-[#1B47DB] text-white shadow-sm'
                : 'text-[#232E32]/65 hover:text-[#232E32]'
            }`,
          },
          'Net Profit',
        ),
      ),
    ),
    h(
      'div',
      { className: 'mt-4 h-[265px] w-full' },
      h(
        ResponsiveContainer,
        { width: '100%', height: '100%' },
        h(
          BarChart,
          {
            data: revenueBars,
            barGap: -28,
            margin: { top: 14, right: 8, left: -12, bottom: 0 },
          },
          h(
            'defs',
            null,
            h(
              'pattern',
              {
                id: 'targetHatch',
                width: '8',
                height: '8',
                patternUnits: 'userSpaceOnUse',
                patternTransform: 'rotate(45)',
              },
              h('line', {
                x1: '0',
                y1: '0',
                x2: '0',
                y2: '8',
                stroke: '#C6C3D7',
                strokeWidth: '3',
              }),
            ),
          ),
          h(CartesianGrid, {
            vertical: false,
            stroke: '#232E32',
            strokeOpacity: 0.06,
            strokeDasharray: '4 4',
          }),
          h(XAxis, {
            dataKey: 'label',
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.55, fontSize: 12 },
          }),
          h(YAxis, {
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.45, fontSize: 11 },
            tickFormatter: (v) => formatCompactCurrency(v),
          }),
          h(Tooltip, {
            cursor: { fill: 'rgba(148, 181, 227, 0.12)', radius: 16 },
            content: ({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null
              const point = payload[0]?.payload
              return h(
                'div',
                {
                  className:
                    'rounded-2xl border border-[#232E32]/10 bg-white px-3.5 py-2.5 shadow-xl',
                },
                h('p', { className: 'text-xs font-bold text-[#232E32]' }, label),
                h(
                  'div',
                  { className: 'mt-1.5 space-y-1 text-xs tabular-nums' },
                  h(
                    'p',
                    {
                      className:
                        'flex items-center justify-between gap-4 text-[#1B47DB]',
                    },
                    h(
                      'span',
                      null,
                      barMetric === 'revenue' ? 'Revenue' : 'Net Profit',
                    ),
                    h('strong', null, formatCurrency(point[barMetric])),
                  ),
                  h(
                    'p',
                    {
                      className:
                        'flex items-center justify-between gap-4 text-[#232E32]/60',
                    },
                    h('span', null, 'Target'),
                    h('span', null, formatCurrency(point.target)),
                  ),
                  h(
                    'p',
                    {
                      className:
                        'flex items-center justify-between gap-4 text-[#B26552]',
                    },
                    h('span', null, 'Expenses'),
                    h('span', null, formatCurrency(point.expenses)),
                  ),
                ),
              )
            },
          }),
          h(Bar, {
            dataKey: 'target',
            barSize: 28,
            radius: [18, 18, 18, 18],
            fill: 'url(#targetHatch)',
            stroke: '#C6C3D7',
            strokeWidth: 1,
          }),
          h(
            Bar,
            {
              dataKey: barMetric,
              barSize: 28,
              radius: [18, 18, 18, 18],
            },
            revenueBars.map((entry) =>
              h(Cell, {
                key: entry.label,
                fill: entry.isPeak
                  ? '#1B47DB'
                  : barMetric === 'revenue'
                    ? '#6997E4'
                    : '#94B5E3',
              }),
            ),
          ),
        ),
      ),
    ),
  )
}

export function CashflowVelocityChart({ timeframe = '30D' }) {
  const cashflowSeries = cashflowSeriesByTimeframe[timeframe]

  return h(
    'article',
    {
      className:
        'rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-5',
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-3' },
      h(
        'div',
        null,
        h(
          'h2',
          { className: 'text-lg font-bold tracking-tight text-[#232E32]' },
          'Cashflow Velocity',
        ),
        h(
          'p',
          { className: 'text-xs text-[#232E32]/55' },
          'Inflow vs Vendor & Cloud Outflow (₹ in thousands)',
        ),
      ),
      h(
        'span',
        {
          className:
            'inline-flex items-center gap-1 rounded-full bg-[#1B47DB]/10 px-2.5 py-1 text-xs font-semibold text-[#1B47DB]',
        },
        h(Wallet, { className: 'h-3.5 w-3.5' }),
        '+21.4%',
      ),
    ),
    h(
      'div',
      { className: 'mt-4 h-[265px] w-full' },
      h(
        ResponsiveContainer,
        { width: '100%', height: '100%' },
        h(
          AreaChart,
          {
            data: cashflowSeries,
            margin: { top: 12, right: 8, left: -16, bottom: 0 },
          },
          h(
            'defs',
            null,
            h(
              'linearGradient',
              { id: 'inflowGrad', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '5%', stopColor: '#1B47DB', stopOpacity: 0.28 }),
              h('stop', { offset: '95%', stopColor: '#94B5E3', stopOpacity: 0.02 }),
            ),
            h(
              'linearGradient',
              { id: 'outflowGrad', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '5%', stopColor: '#B26552', stopOpacity: 0.22 }),
              h('stop', { offset: '95%', stopColor: '#B26552', stopOpacity: 0.01 }),
            ),
          ),
          h(CartesianGrid, {
            vertical: false,
            stroke: '#232E32',
            strokeOpacity: 0.06,
            strokeDasharray: '4 4',
          }),
          h(XAxis, {
            dataKey: 'period',
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.55, fontSize: 12 },
          }),
          h(YAxis, {
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.45, fontSize: 11 },
            tickFormatter: (v) => `₹${v}K`,
          }),
          h(Tooltip, null),
          h(Area, {
            type: 'monotone',
            dataKey: 'inflow',
            stroke: '#1B47DB',
            strokeWidth: 2.5,
            fill: 'url(#inflowGrad)',
          }),
          h(Area, {
            type: 'monotone',
            dataKey: 'outflow',
            stroke: '#B26552',
            strokeWidth: 2,
            fill: 'url(#outflowGrad)',
          }),
        ),
      ),
    ),
  )
}

export function CustomerGrowthChart({ timeframe = '30D' }) {
  const growthSeries = customerGrowthData[timeframe]

  return h(
    'article',
    {
      className:
        'flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-4',
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-2' },
      h(
        'div',
        null,
        h(
          'h2',
          { className: 'text-lg font-bold tracking-tight text-[#232E32]' },
          'Customer Growth',
        ),
        h('p', { className: 'text-xs text-[#232E32]/55' }, 'New vs returning accounts'),
      ),
      h(
        'span',
        {
          className:
            'rounded-full bg-[#94B5E3]/28 px-2.5 py-1 text-xs font-semibold text-[#1B47DB]',
        },
        '+24.6% YoY',
      ),
    ),
    h(
      'div',
      { className: 'mt-4 h-[195px] w-full' },
      h(
        ResponsiveContainer,
        { width: '100%', height: '100%' },
        h(
          BarChart,
          {
            data: growthSeries,
            margin: { top: 6, right: 4, left: -20, bottom: 0 },
          },
          h(CartesianGrid, {
            vertical: false,
            stroke: '#232E32',
            strokeOpacity: 0.06,
            strokeDasharray: '4 4',
          }),
          h(XAxis, {
            dataKey: 'period',
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.55, fontSize: 11 },
          }),
          h(YAxis, {
            axisLine: false,
            tickLine: false,
            tick: { fill: '#232E32', opacity: 0.45, fontSize: 11 },
          }),
          h(Tooltip, { cursor: { fill: 'rgba(198, 195, 215, 0.18)' } }),
          h(Bar, {
            dataKey: 'returningCustomers',
            stackId: 'cust',
            fill: '#94B5E3',
            radius: [0, 0, 8, 8],
            barSize: 18,
          }),
          h(Bar, {
            dataKey: 'newCustomers',
            stackId: 'cust',
            fill: '#1B47DB',
            radius: [8, 8, 0, 0],
            barSize: 18,
          }),
        ),
      ),
    ),
  )
}

export function RetentionGaugeCard() {
  const retentionPercent = 94.2
  const arcRadius = 76
  const arcCircumference = Math.PI * arcRadius
  const arcDashOffset = arcCircumference * (1 - retentionPercent / 100)

  return h(
    'article',
    {
      className:
        'flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-4',
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-2' },
      h(
        'div',
        null,
        h(
          'h2',
          { className: 'text-lg font-bold tracking-tight text-[#232E32]' },
          'Retention & Loyalty',
        ),
        h(
          'p',
          { className: 'text-xs text-[#232E32]/55' },
          'Net dollar retention & 6-month cohort',
        ),
      ),
      h(
        'span',
        {
          className:
            'rounded-full bg-[#C6C3D7]/40 px-2.5 py-1 text-xs font-semibold text-[#232E32]',
        },
        'NDR',
      ),
    ),
    h(
      'div',
      { className: 'relative mx-auto mt-2 flex flex-col items-center' },
      h(
        'svg',
        {
          viewBox: '0 0 200 112',
          className: 'w-full max-w-[230px]',
          role: 'img',
          'aria-label': '94.2% Net Retention Rate',
        },
        h('path', {
          d: 'M 24 96 A 76 76 0 0 1 176 96',
          fill: 'none',
          stroke: '#EBEBEC',
          strokeWidth: '20',
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M 24 96 A 76 76 0 0 1 176 96',
          fill: 'none',
          stroke: '#1B47DB',
          strokeWidth: '20',
          strokeLinecap: 'round',
          strokeDasharray: arcCircumference,
          strokeDashoffset: arcDashOffset,
        }),
      ),
      h(
        'div',
        { className: '-mt-12 text-center' },
        h(
          'p',
          {
            className:
              'text-3xl font-extrabold tracking-tight text-[#232E32] tabular-nums',
          },
          `${retentionPercent}%`,
        ),
        h(
          'p',
          { className: 'text-xs font-medium text-[#232E32]/55' },
          'Net Dollar Retention',
        ),
      ),
    ),
    h(
      'div',
      { className: 'mt-5 grid grid-cols-6 gap-2' },
      retentionCohorts.map((c) =>
        h(
          'div',
          { key: c.month, className: 'flex flex-col items-center gap-1' },
          h(
            'div',
            {
              className:
                'flex h-12 w-full items-end overflow-hidden rounded-lg bg-[#EBEBEC]/80 p-0.5',
            },
            h('div', {
              className:
                'w-full rounded-md bg-gradient-to-t from-[#1B47DB] to-[#6997E4]',
              style: { height: `${c.retained}%` },
            }),
          ),
          h(
            'span',
            { className: 'text-[11px] font-semibold text-[#232E32]/65' },
            c.month,
          ),
        ),
      ),
    ),
  )
}

export function PaymentFunnelCard() {
  return h(
    'article',
    {
      className:
        'flex flex-col justify-between rounded-[24px] border border-[#232E32]/8 bg-white p-5 shadow-[0_6px_24px_rgba(35,46,50,0.04)] sm:p-6 lg:col-span-4',
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-2' },
      h(
        'div',
        null,
        h(
          'h2',
          { className: 'text-lg font-bold tracking-tight text-[#232E32]' },
          'Payment Funnel',
        ),
        h(
          'p',
          { className: 'text-xs text-[#232E32]/55' },
          'Authorization to reconciliation conversion',
        ),
      ),
      h(
        'span',
        {
          className:
            'inline-flex items-center gap-1 rounded-full bg-[#B26552]/14 px-2.5 py-1 text-xs font-semibold text-[#B26552]',
        },
        '73.6% E2E',
      ),
    ),
    h(
      'div',
      { className: 'mt-4 space-y-3' },
      paymentFunnelStages.map((stage, idx) => {
        const widthPct = Math.round(
          (stage.count / paymentFunnelStages[0].count) * 100,
        )
        return h(
          'div',
          { key: stage.id, className: 'space-y-1' },
          h(
            'div',
            { className: 'flex items-center justify-between text-xs' },
            h('span', { className: 'font-semibold text-[#232E32]' }, stage.stage),
            h(
              'span',
              { className: 'flex items-center gap-2 tabular-nums' },
              h(
                'strong',
                { className: 'text-[#232E32]' },
                stage.count.toLocaleString('en-IN'),
              ),
              idx > 0
                ? h(
                    'span',
                    { className: 'text-[11px] font-semibold text-[#B26552]' },
                    `-${stage.dropOffRate}%`,
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'h-3 w-full overflow-hidden rounded-full bg-[#EBEBEC]' },
            h('div', {
              className: 'h-full rounded-full transition-all duration-500',
              style: { width: `${widthPct}%`, backgroundColor: stage.color },
            }),
          ),
        )
      }),
    ),
    h(
      'div',
      { className: 'mt-5 border-t border-[#232E32]/8 pt-3.5' },
      h(
        'div',
        { className: 'flex h-2.5 w-full overflow-hidden rounded-full bg-[#EBEBEC]' },
        paymentMethodSplit.map((m) =>
          h('div', {
            key: m.method,
            style: { width: `${m.share}%`, backgroundColor: m.color },
          }),
        ),
      ),
    ),
  )
}

