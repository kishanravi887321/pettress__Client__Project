import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import { loadAgents, saveAgents, type Agent } from './agents'
import './AgentsPage.css'

function AgentsDashboardPage() {
  const [agents, setAgents] = useState<Agent[]>(loadAgents)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notice, setNotice] = useState('')
  const [isAddFormOpen, setIsAddFormOpen] = useState(false)

  function handleAddAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    if (!trimmedName) {
      setNotice('Enter the agent’s name.')
      return
    }

    const phoneDigits = phone.replace(/\D/g, '').length
    if (phoneDigits < 7 || phoneDigits > 15) {
      setNotice('Enter a phone number with 7 to 15 digits.')
      return
    }

    const nextAgents = [
      ...agents,
      { id: crypto.randomUUID(), name: trimmedName, phone: phone.trim(), records: [] },
    ]

    try {
      saveAgents(nextAgents)
    } catch {
      setNotice('Unable to save this agent in your browser. Check your storage settings and try again.')
      return
    }

    setAgents(nextAgents)
    setName('')
    setPhone('')
    setNotice('')
    setIsAddFormOpen(false)
  }

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agents-content">
        <section aria-labelledby="agents-page-title" className="agents-welcome">
          <div>
            <p className="agents-eyebrow">CONTACT DIRECTORY</p>
            <h1 id="agents-page-title">Your agents</h1>
            <p>Manage your agent contacts and open a profile to see their details.</p>
          </div>
          <div className="agents-header-actions">
            <div aria-label={`${agents.length} agents`} className="agents-count">
              <strong>{agents.length}</strong>
              <span>{agents.length === 1 ? 'agent' : 'agents'}</span>
            </div>
            <button
              aria-controls="agent-entry-panel"
              aria-expanded={isAddFormOpen}
              aria-label={isAddFormOpen ? 'Close add agent form' : 'Add agent'}
              className="agent-add-toggle"
              onClick={() => {
                setIsAddFormOpen((isOpen) => !isOpen)
                setNotice('')
              }}
              title={isAddFormOpen ? 'Close add agent form' : 'Add agent'}
              type="button"
            >
              <span aria-hidden="true">{isAddFormOpen ? '×' : '+'}</span>
            </button>
          </div>
        </section>

        <section
          aria-labelledby="add-agent-title"
          className="agent-form-card"
          hidden={!isAddFormOpen}
          id="agent-entry-panel"
        >
          <div className="agent-section-heading">
            <span aria-hidden="true" className="agent-section-icon">＋</span>
            <div>
              <h2 id="add-agent-title">Add an agent</h2>
              <p>Enter the agent’s name and phone number.</p>
            </div>
          </div>

          <form className="agent-entry-form" onSubmit={handleAddAgent}>
            <div className="agent-input-field">
              <label htmlFor="agentName">Agent name</label>
              <input
                autoComplete="name"
                id="agentName"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter full name"
                required
                value={name}
              />
            </div>
            <div className="agent-input-field">
              <label htmlFor="agentPhone">Phone number</label>
              <input
                autoComplete="tel"
                id="agentPhone"
                inputMode="tel"
                maxLength={24}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98765 43210"
                required
                type="tel"
                value={phone}
              />
            </div>
            <button className="agent-add-button" type="submit">
              <span aria-hidden="true">＋</span>
              Add agent
            </button>
          </form>
          <p aria-live="polite" className={`agent-form-notice${notice ? ' visible' : ''}`} role="status">
            {notice}
          </p>
        </section>

        <section aria-labelledby="agent-list-title" className="agent-list-card">
          <div className="agent-list-heading">
            <div>
              <p className="agents-eyebrow">YOUR DIRECTORY</p>
              <h2 id="agent-list-title">All agents</h2>
            </div>
            <span className="agent-list-total">{agents.length} total</span>
          </div>

          {agents.length > 0 ? (
            <div className="agent-table-wrap">
              <table className="agent-table">
                <thead>
                  <tr>
                    <th scope="col">Agent name</th>
                    <th scope="col">Phone number</th>
                    <th scope="col"><span className="visually-hidden">Open profile</span></th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent) => (
                    <tr key={agent.id}>
                      <td>
                        <Link className="agent-name-link" to={`/agents/${agent.id}`}>
                          <span aria-hidden="true" className="agent-row-avatar">
                            {agent.name.charAt(0).toUpperCase()}
                          </span>
                          {agent.name}
                        </Link>
                      </td>
                      <td>
                        <a className="agent-phone-link" href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`}>
                          {agent.phone}
                        </a>
                      </td>
                      <td className="agent-row-action">
                        <Link aria-label={`View ${agent.name} details`} className="agent-open-link" to={`/agents/${agent.id}`}>
                          View details <span aria-hidden="true">→</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="agents-empty-state">
              <span aria-hidden="true" className="agents-empty-icon">♙</span>
              <h3>No agents yet</h3>
              <p>Use the form above to add your first agent.</p>
            </div>
          )}

          <p className="demo-data-note">
            Sample agents are demo data. New agents are saved in this browser only.
          </p>
        </section>
      </div>
    </main>
  )
}

export default AgentsDashboardPage
