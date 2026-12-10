import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { logoutFromBackend } from './services/auth.api'

const userEmailKey = 'train-info-user-email'

type ProductCategory = 'software' | 'ip' | 'vps'

function getActiveProductCategory(pathname: string): ProductCategory | null {
  if (pathname === '/expenses/software' || pathname === '/sales/software') {
    return 'software'
  }
  if (pathname === '/expenses/ip' || pathname === '/sales/ip') {
    return 'ip'
  }
  if (pathname === '/expenses/vps' || pathname === '/sales/vps') {
    return 'vps'
  }
  return null
}

function AgentHeader() {
  const [signOutError, setSignOutError] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const email = sessionStorage.getItem(userEmailKey) ?? ''
  const initial = email.charAt(0).toUpperCase() || 'T'
  const isAgentsActive = pathname === '/dashboard' || pathname.startsWith('/agents/')
  const activeProductCategory = getActiveProductCategory(pathname)

  async function handleSignOut() {
    setSignOutError('')
    try {
      await logoutFromBackend()
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Sign out failed.')
      return
    }

    sessionStorage.removeItem(userEmailKey)
    navigate('/login')
  }

  return (
    <aside aria-label="Workspace navigation" className="agents-sidebar">
      <Link aria-label="Business Desk Rale dashboard" className="agents-brand" to="/dashboard">
        <span className="agents-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path d="M16 3.5c-5.8 0-9.5 2.2-9.5 7v9c0 3.3 2.6 5.5 6 5.5h7c3.4 0 6-2.2 6-5.5v-9c0-4.8-3.7-7-9.5-7Z" stroke="currentColor" strokeWidth="1.8" />
            <path d="M9 12h14M11 20h.1m9.8 0h.1M11 28l3-3m7 3-3-3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            <path d="M10 7.5h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          </svg>
        </span>
        <span className="agents-brand-name">Business Desk Rale</span>
      </Link>

      <p className="agents-sidebar-label">WORKSPACE</p>
      <nav aria-label="Main navigation" className="agents-nav">
        <Link
          aria-current={isAgentsActive ? 'page' : undefined}
          className={`agents-nav-link${isAgentsActive ? ' active' : ''}`}
          to="/dashboard"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h5A1.5 1.5 0 0 1 12 5.5v5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 10.5v-5ZM14 5.5A1.5 1.5 0 0 1 15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5v-3ZM4 16.5A1.5 1.5 0 0 1 5.5 15h3A1.5 1.5 0 0 1 10 16.5v3A1.5 1.5 0 0 1 8.5 21h-3A1.5 1.5 0 0 1 4 19.5v-3ZM12 15.5A1.5 1.5 0 0 1 13.5 14h5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5v-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
          </svg>
          Dashboard
        </Link>
        <details className="agents-nav-group" open={activeProductCategory === 'software'}>
          <summary className={`agents-nav-link agents-nav-group-toggle${activeProductCategory === 'software' ? ' active' : ''}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M6 3.75h8.5l3.75 3.75v12.75H6z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
              <path d="M14 3.75V8h4.25M9 12h6M9 15.5h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
            Software
            <span aria-hidden="true" className="agents-nav-chevron">⌄</span>
          </summary>
          <div className="agents-subnav">
            <Link aria-current={pathname === '/expenses/software' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/expenses/software' ? ' active' : ''}`} to="/expenses/software">Expenses</Link>
            <Link aria-current={pathname === '/sales/software' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/sales/software' ? ' active' : ''}`} to="/sales/software">Sales</Link>
          </div>
        </details>
        <details className="agents-nav-group" open={activeProductCategory === 'ip'}>
          <summary className={`agents-nav-link agents-nav-group-toggle${activeProductCategory === 'ip' ? ' active' : ''}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3.9 12h16.2M12 3.75c2.1 2.2 3.1 4.95 3.1 8.25s-1 6.05-3.1 8.25c-2.1-2.2-3.1-4.95-3.1-8.25s1-6.05 3.1-8.25Z" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            IP
            <span aria-hidden="true" className="agents-nav-chevron">⌄</span>
          </summary>
          <div className="agents-subnav">
            <Link aria-current={pathname === '/expenses/ip' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/expenses/ip' ? ' active' : ''}`} to="/expenses/ip">Expenses</Link>
            <Link aria-current={pathname === '/sales/ip' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/sales/ip' ? ' active' : ''}`} to="/sales/ip">Sales</Link>
          </div>
        </details>
        <details className="agents-nav-group" open={activeProductCategory === 'vps'}>
          <summary className={`agents-nav-link agents-nav-group-toggle${activeProductCategory === 'vps' ? ' active' : ''}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="4.25" width="16" height="6.25" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
              <rect x="4" y="13.5" width="16" height="6.25" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7.5 7.4h.1m3.1 0h5m-8.2 9.2h.1m3.1 0h5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
            </svg>
            VPS
            <span aria-hidden="true" className="agents-nav-chevron">⌄</span>
          </summary>
          <div className="agents-subnav">
            <Link aria-current={pathname === '/expenses/vps' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/expenses/vps' ? ' active' : ''}`} to="/expenses/vps">Expenses</Link>
            <Link aria-current={pathname === '/sales/vps' ? 'page' : undefined} className={`agents-subnav-link${pathname === '/sales/vps' ? ' active' : ''}`} to="/sales/vps">Sales</Link>
          </div>
        </details>
        <Link
          aria-current={pathname === '/files' ? 'page' : undefined}
          className={`agents-nav-link${pathname === '/files' ? ' active' : ''}`}
          to="/files"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path d="M6 3.75h8.5l3.75 3.75v12.75H6z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
            <path d="M14 3.75V8h4.25M9 12h6M9 15.5h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          </svg>
          Files
        </Link>
      </nav>

      <div className="agents-sidebar-bottom">
        <div className="agents-account">
          <span aria-hidden="true" className="agents-avatar">{initial}</span>
          <span className="agents-account-email">{email || 'Business Desk Rale user'}</span>
        </div>
        <button className="agents-sign-out" onClick={handleSignOut} type="button">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <path d="M8 3.5h-3A1.5 1.5 0 0 0 3.5 5v10A1.5 1.5 0 0 0 5 16.5h3m4-10 3.5 3.5L12 13.5m3.5-3.5H7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          </svg>
          Sign out
        </button>
        {signOutError && (
          <p aria-live="polite" className="text-xs text-red-200" role="alert">
            {signOutError}
          </p>
        )}
      </div>
    </aside>
  )
}

export default AgentHeader
