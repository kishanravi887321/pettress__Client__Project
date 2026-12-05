import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import {
  loadAgents,
  saveAgents,
  type Agent,
  type AgentRecord,
  type JourneyQuota,
  type PaymentMethod,
  type PaymentStatus,
} from './agents'
import './AgentsPage.css'

type RecordForm = Omit<
  AgentRecord,
  'id' | 'passengerCount' | 'farePrice' | 'totalAmount' | 'paymentReceived' | 'remainingDues' | 'profit'
> & {
  passengerCount: string
  farePrice: string
  totalAmount: string
  paymentReceived: string
  remainingDues: string
  profit: string
}

const paymentMethods: PaymentMethod[] = ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other']
const journeyQuotas: JourneyQuota[] = [
  'Tatkal',
  'Premium Tatkal',
  'General (Opening)',
  'Counter',
  'VIP',
]
const financialFields = [
  { field: 'farePrice', label: 'Fare price' },
  { field: 'totalAmount', label: 'Total amount' },
  { field: 'paymentReceived', label: 'Payment received' },
  { field: 'remainingDues', label: 'Remaining dues' },
  { field: 'profit', label: 'Profit' },
] as const
const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
  style: 'currency',
  currency: 'INR',
})

function getLocalDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function createEmptyRecordForm(): RecordForm {
  return {
    journeyDate: getLocalDateValue(),
    pnr: '',
    from: '',
    to: '',
    passengerCount: '1',
    quota: 'General (Opening)',
    farePrice: '0',
    totalAmount: '0',
    paymentReceived: '0',
    remainingDues: '0',
    profit: '0',
    paymentMethod: 'UPI',
    paymentStatus: 'remaining',
  }
}

function formatJourneyDate(value: string) {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatAmount(value: number) {
  return rupeeFormatter.format(value)
}

function getPaymentStatusLabel(status: PaymentStatus) {
  return status === 'paid' ? 'Paid' : 'Remaining'
}

function AgentDetailsPage() {
  const { agentId } = useParams()
  const [agents, setAgents] = useState<Agent[]>(loadAgents)
  const agent = agents.find((savedAgent) => savedAgent.id === agentId)
  const [isRecordFormOpen, setIsRecordFormOpen] = useState(false)
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [recordForm, setRecordForm] = useState<RecordForm>(createEmptyRecordForm)
  const [notice, setNotice] = useState('')

  function closeRecordForm() {
    setIsRecordFormOpen(false)
    setEditingRecordId(null)
    setRecordForm(createEmptyRecordForm())
    setNotice('')
  }

  function openNewRecordForm() {
    setEditingRecordId(null)
    setRecordForm(createEmptyRecordForm())
    setNotice('')
    setIsRecordFormOpen(true)
  }

  function editRecord(record: AgentRecord) {
    setEditingRecordId(record.id)
    setRecordForm({
      journeyDate: record.journeyDate,
      pnr: record.pnr,
      from: record.from,
      to: record.to,
      passengerCount: String(record.passengerCount),
      quota: record.quota,
      farePrice: String(record.farePrice),
      totalAmount: String(record.totalAmount),
      paymentReceived: String(record.paymentReceived),
      remainingDues: String(record.remainingDues),
      profit: String(record.profit),
      paymentMethod: record.paymentMethod,
      paymentStatus: record.paymentStatus,
    })
    setNotice('')
    setIsRecordFormOpen(true)
  }

  function updateRecordForm<K extends keyof RecordForm>(field: K, value: RecordForm[K]) {
    setRecordForm((currentForm) => ({ ...currentForm, [field]: value }))
  }

  function handleRecordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!agent) {
      return
    }

    const passengerCount = Number(recordForm.passengerCount)
    if (!Number.isInteger(passengerCount) || passengerCount < 1) {
      setNotice('Enter a passenger count of at least one.')
      return
    }

    const financialAmounts: Pick<
      AgentRecord,
      'farePrice' | 'totalAmount' | 'paymentReceived' | 'remainingDues' | 'profit'
    > = {
      farePrice: Number(recordForm.farePrice),
      totalAmount: Number(recordForm.totalAmount),
      paymentReceived: Number(recordForm.paymentReceived),
      remainingDues: Number(recordForm.remainingDues),
      profit: Number(recordForm.profit),
    }
    if (Object.values(financialAmounts).some((amount) => !Number.isFinite(amount) || amount < 0)) {
      setNotice('Enter valid amounts that are zero or greater.')
      return
    }

    const from = recordForm.from.trim()
    const to = recordForm.to.trim()
    if (from.toLocaleLowerCase() === to.toLocaleLowerCase()) {
      setNotice('Choose different departure and destination locations.')
      return
    }

    const nextRecord: AgentRecord = {
      id: editingRecordId ?? crypto.randomUUID(),
      journeyDate: recordForm.journeyDate,
      pnr: recordForm.pnr.trim(),
      from,
      to,
      passengerCount,
      quota: recordForm.quota,
      ...financialAmounts,
      paymentMethod: recordForm.paymentMethod,
      paymentStatus: recordForm.paymentStatus,
    }
    const nextRecords = editingRecordId
      ? agent.records.map((record) => record.id === editingRecordId ? nextRecord : record)
      : [nextRecord, ...agent.records]
    const nextAgent = { ...agent, records: nextRecords }
    const nextAgents = agents.map((savedAgent) =>
      savedAgent.id === agent.id ? nextAgent : savedAgent,
    )

    try {
      saveAgents(nextAgents)
    } catch {
      setNotice('Unable to save this journey in your browser. Check your storage settings and try again.')
      return
    }

    setAgents(nextAgents)
    closeRecordForm()
  }

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agent-detail-content">
        <Link className="agent-back-link" to="/dashboard">
          <span aria-hidden="true">←</span> Back to agents
        </Link>

        {agent ? (
          <>
            <section aria-labelledby="agent-detail-name" className="agent-detail-card">
              <p className="agents-eyebrow">AGENT PROFILE</p>
              <div className="agent-profile-heading">
                <span aria-hidden="true" className="agent-profile-avatar">
                  {agent.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <h1 id="agent-detail-name">{agent.name}</h1>
                  <p>Agent contact details</p>
                </div>
              </div>

              <div className="agent-detail-divider" />

              <div className="agent-detail-field">
                <span aria-hidden="true" className="agent-detail-icon">☎</span>
                <div>
                  <p>Phone number</p>
                  <a href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`}>{agent.phone}</a>
                </div>
              </div>
              <a className="agent-call-button" href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`}>
                Call agent
              </a>
            </section>

            <section aria-labelledby="agent-records-title" className="agent-records-card">
              <div className="agent-records-heading">
                <div>
                  <p className="agents-eyebrow">JOURNEYS & PAYMENTS</p>
                  <h2 id="agent-records-title">Journey records</h2>
                </div>
                <button className="record-add-button" onClick={openNewRecordForm} type="button">
                  <span aria-hidden="true">＋</span>
                  Add record
                </button>
              </div>

              {isRecordFormOpen && (
                <form className="record-form" onSubmit={handleRecordSubmit}>
                  <div className="record-form-heading">
                    <h3>{editingRecordId ? 'Update journey record' : 'Add journey record'}</h3>
                    <button className="record-cancel-button" onClick={closeRecordForm} type="button">
                      Cancel
                    </button>
                  </div>

                  <div className="record-form-grid">
                    <div className="record-input-field">
                      <label htmlFor="recordJourneyDate">Journey date</label>
                      <input
                        id="recordJourneyDate"
                        onChange={(event) => updateRecordForm('journeyDate', event.target.value)}
                        required
                        type="date"
                        value={recordForm.journeyDate}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordPnr">PNR</label>
                      <input
                        autoComplete="off"
                        id="recordPnr"
                        maxLength={24}
                        onChange={(event) => updateRecordForm('pnr', event.target.value)}
                        placeholder="Enter PNR"
                        required
                        value={recordForm.pnr}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordFrom">From</label>
                      <input
                        id="recordFrom"
                        maxLength={100}
                        onChange={(event) => updateRecordForm('from', event.target.value)}
                        placeholder="Departure station"
                        required
                        value={recordForm.from}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordTo">To</label>
                      <input
                        id="recordTo"
                        maxLength={100}
                        onChange={(event) => updateRecordForm('to', event.target.value)}
                        placeholder="Destination station"
                        required
                        value={recordForm.to}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordPassengerCount">Number of passengers</label>
                      <input
                        id="recordPassengerCount"
                        min="1"
                        onChange={(event) => updateRecordForm('passengerCount', event.target.value)}
                        required
                        step="1"
                        type="number"
                        value={recordForm.passengerCount}
                      />
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordQuota">Quota</label>
                      <select
                        id="recordQuota"
                        onChange={(event) => {
                          const quota = journeyQuotas.find((value) => value === event.target.value)
                          if (quota) {
                            updateRecordForm('quota', quota)
                          }
                        }}
                        required
                        value={recordForm.quota}
                      >
                        {journeyQuotas.map((quota) => (
                          <option key={quota} value={quota}>{quota}</option>
                        ))}
                      </select>
                    </div>
                    {financialFields.map(({ field, label }) => (
                      <div className="record-input-field" key={field}>
                        <label htmlFor={`record-${field}`}>{label} (₹)</label>
                        <input
                          id={`record-${field}`}
                          min="0"
                          onChange={(event) => updateRecordForm(field, event.target.value)}
                          required
                          step="0.01"
                          type="number"
                          value={recordForm[field]}
                        />
                      </div>
                    ))}
                    <div className="record-input-field">
                      <label htmlFor="recordPaymentMethod">Payment method</label>
                      <select
                        id="recordPaymentMethod"
                        onChange={(event) => {
                          const method = paymentMethods.find((value) => value === event.target.value)
                          if (method) {
                            updateRecordForm('paymentMethod', method)
                          }
                        }}
                        value={recordForm.paymentMethod}
                      >
                        {paymentMethods.map((method) => (
                          <option key={method} value={method}>{method}</option>
                        ))}
                      </select>
                    </div>
                    <div className="record-input-field">
                      <label htmlFor="recordPaymentStatus">Payment status</label>
                      <select
                        id="recordPaymentStatus"
                        onChange={(event) => {
                          const status = event.target.value
                          if (status === 'paid' || status === 'remaining') {
                            updateRecordForm('paymentStatus', status)
                          }
                        }}
                        value={recordForm.paymentStatus}
                      >
                        <option value="paid">Paid</option>
                        <option value="remaining">Remaining</option>
                      </select>
                    </div>
                  </div>

                  <p className="record-form-hint">Enter each amount manually; values are not calculated automatically.</p>
                  {notice && <p aria-live="polite" className="record-form-notice" role="status">{notice}</p>}
                  <div className="record-form-actions">
                    <button className="record-save-button" type="submit">
                      {editingRecordId ? 'Update record' : 'Save record'}
                    </button>
                  </div>
                </form>
              )}

              {agent.records.length > 0 ? (
                <div className="agent-record-list">
                  {agent.records.map((record) => (
                    <article className="agent-record-card" key={record.id}>
                      <div className="agent-record-card-heading">
                        <div>
                          <span className="record-card-label">PNR</span>
                          <strong className="record-pnr">{record.pnr}</strong>
                        </div>
                        <button
                          aria-label={`Edit PNR ${record.pnr}`}
                          className="record-edit-button"
                          onClick={() => editRecord(record)}
                          type="button"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="record-card-route">
                        <span>{record.from}</span>
                        <span aria-hidden="true"> → </span>
                        <span>{record.to}</span>
                      </div>
                      <div className="record-card-meta">
                        <time dateTime={record.journeyDate}>{formatJourneyDate(record.journeyDate)}</time>
                        <span>{record.passengerCount} {record.passengerCount === 1 ? 'passenger' : 'passengers'}</span>
                        <span className="record-quota">{record.quota}</span>
                        <span>{record.paymentMethod}</span>
                        <span className={`record-payment-status ${record.paymentStatus}`}>
                          {getPaymentStatusLabel(record.paymentStatus)}
                        </span>
                      </div>
                      <dl className="record-financial-grid">
                        {financialFields.map(({ field, label }) => (
                          <div key={field}>
                            <dt>{label}</dt>
                            <dd>{formatAmount(record[field])}</dd>
                          </div>
                        ))}
                      </dl>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="agent-records-empty">
                  <h3>No journey records yet</h3>
                  <p>Add a PNR to keep this agent’s journey and payment details together.</p>
                </div>
              )}
              <p className="record-demo-note">
                Demo PNRs are sample data. Records are saved in this browser under this agent.
              </p>
            </section>
          </>
        ) : (
          <section aria-labelledby="missing-agent-title" className="agent-detail-card agent-not-found">
            <p className="agents-eyebrow">AGENT PROFILE</p>
            <h1 id="missing-agent-title">Agent not found</h1>
            <p>This agent may have been removed from the browser’s saved data.</p>
            <Link className="agent-call-button" to="/dashboard">Return to agents</Link>
          </section>
        )}
      </div>
    </main>
  )
}

export default AgentDetailsPage
