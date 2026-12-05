import { Link, useParams } from 'react-router-dom'
import AgentHeader from './AgentHeader'
import { loadAgents } from './agents'
import './AgentsPage.css'

function AgentDetailsPage() {
  const { agentId } = useParams()
  const agent = loadAgents().find((savedAgent) => savedAgent.id === agentId)

  return (
    <main className="agents-page">
      <AgentHeader />

      <div className="agent-detail-content">
        <Link className="agent-back-link" to="/dashboard">
          <span aria-hidden="true">←</span> Back to agents
        </Link>

        {agent ? (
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
