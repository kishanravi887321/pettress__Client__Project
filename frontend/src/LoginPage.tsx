import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import './App.css'

const currentYear = new Date().getFullYear()
const userEmailKey = 'train-info-user-email'

function LoginPage() {
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [notice, setNotice] = useState('')
  const [email, setEmail] = useState('')
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sessionStorage.setItem(userEmailKey, email.trim())
    navigate('/dashboard')
  }

  return (
    <main className="login-page">
      <section className="login-shell" aria-label="Train Info Portal sign in">
        <aside className="welcome-panel">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M16 3.5c-5.8 0-9.5 2.2-9.5 7v9c0 3.3 2.6 5.5 6 5.5h7c3.4 0 6-2.2 6-5.5v-9c0-4.8-3.7-7-9.5-7Z" stroke="currentColor" strokeWidth="1.8" />
                <path d="M9 12h14M11 20h.1m9.8 0h.1M11 28l3-3m7 3-3-3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                <path d="M10 7.5h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
            </span>
            <span className="brand-name">Train<span>Info</span></span>
          </div>

          <div className="welcome-copy">
            <p className="eyebrow">YOUR AGENTS, ORGANIZED</p>
            <h2>Keep your agent contacts close at hand.</h2>
            <p className="welcome-description">
              Find agent contact details quickly and keep your directory up to date.
            </p>
          </div>

          <div className="journey-card" aria-label="Portal features">
            <div className="journey-card-heading">
              <span className="journey-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M4 19.5h16M6.5 16V9.5l5.5-4 5.5 4V16M9.5 16v-3h5v3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
                </svg>
              </span>
              <span>Everything in one place</span>
            </div>
            <div className="feature-list">
              <div className="feature-item">
                <span className="feature-check" aria-hidden="true">✓</span>
                <span>Manage your agent directory</span>
              </div>
              <div className="feature-item">
                <span className="feature-check" aria-hidden="true">✓</span>
                <span>Clear, easy-to-find information</span>
              </div>
              <div className="feature-item">
                <span className="feature-check" aria-hidden="true">✓</span>
                <span>Open agent profiles in one click</span>
              </div>
            </div>
            <div className="route-decoration" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="panel-caption">
            <span className="caption-line" />
            <span>CONNECT <i /> ORGANIZE <i /> GO</span>
          </div>
        </aside>

        <section className="form-panel">
          <div className="form-content">
            <div className="mobile-brand brand">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <path d="M16 3.5c-5.8 0-9.5 2.2-9.5 7v9c0 3.3 2.6 5.5 6 5.5h7c3.4 0 6-2.2 6-5.5v-9c0-4.8-3.7-7-9.5-7Z" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M9 12h14M11 20h.1m9.8 0h.1M11 28l3-3m7 3-3-3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                  <path d="M10 7.5h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                </svg>
              </span>
              <span className="brand-name">Train<span>Info</span></span>
            </div>

            <div className="form-heading">
              <p className="form-eyebrow">WELCOME BACK</p>
              <h1>Sign in to your account</h1>
              <p className="form-subtitle">Enter your details to continue to Train Info.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <label className="field-label" htmlFor="email">Email address</label>
              <div className="input-wrap">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="3.5" y="5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                  <path d="m5 7 7 5.5L19 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
                </svg>
                <input
                  autoComplete="email"
                  id="email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </div>

              <div className="password-label-row">
                <label className="field-label" htmlFor="password">Password</label>
                <button
                  className="text-button"
                  onClick={() => setNotice('Password reset is not set up yet. Contact your administrator.')}
                  type="button"
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-wrap">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4.5" y="10" width="15" height="11" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
                </svg>
                <input
                  autoComplete="current-password"
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  required
                  type={passwordVisible ? 'text' : 'password'}
                />
                <button
                  aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                  aria-pressed={passwordVisible}
                  className="password-toggle"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {passwordVisible ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className="form-options">
                <label className="remember-option">
                  <input name="remember" type="checkbox" />
                  <span className="custom-checkbox" aria-hidden="true" />
                  <span>Keep me signed in</span>
                </label>
              </div>

              <button className="submit-button" type="submit">
                <span>Sign in</span>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
                </svg>
              </button>

              <p aria-live="polite" className="form-notice" role="status">{notice}</p>
            </form>

            <div className="security-note">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 2.5 3.5 5v4.7c0 3.7 2.8 6.7 6.5 7.8 3.7-1.1 6.5-4.1 6.5-7.8V5L10 2.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.4" />
                <path d="m7.5 9.8 1.7 1.7 3.5-3.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
              </svg>
              <span>Access is managed by your organization.</span>
            </div>
          </div>

          <footer className="form-footer">
            <span>© {currentYear} Train Info</span>
            <span className="footer-divider" />
            <span>For authorized users</span>
          </footer>
        </section>
      </section>
      <p className="page-caption">A simpler way to manage your agents.</p>
    </main>
  )
}

export default LoginPage
