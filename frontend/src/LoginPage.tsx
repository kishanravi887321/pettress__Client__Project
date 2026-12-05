import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#EBEBEC] p-4 sm:p-6">
      <section
        aria-label="TrainInfo Portal sign in"
        className="grid w-full max-w-[1040px] grid-cols-1 overflow-hidden rounded-[28px] border border-[#232E32]/8 bg-white shadow-[0_24px_60px_-20px_rgba(35,46,50,0.16)] lg:grid-cols-12"
      >
        {/* Left Feature Panel */}
        <aside className="bg-hero-mesh flex flex-col justify-between p-8 text-white lg:col-span-5 lg:p-10">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold tracking-tight">
                Train<span className="text-[#94B5E3]">Info</span>
              </span>
            </div>

            <div className="mt-10">
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#94B5E3] uppercase">
                FinOps & Agent Intelligence
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug tracking-tight sm:text-[28px]">
                Modern financial clarity for your rail & cloud desks.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Track revenue velocity, agent settlements, customer growth, and payment funnels in one unified workspace.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <p className="text-xs font-bold tracking-wider text-[#94B5E3] uppercase">
              Included Workspace Tools
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-white/90">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#94B5E3]" />
                Real-time revenue & cashflow analytics
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#94B5E3]" />
                Agent directory & PNR settlement ledger
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#94B5E3]" />
                Software, VPS & IP billing pipelines
              </li>
            </ul>
          </div>

          <p className="mt-8 text-xs font-medium tracking-widest text-white/55 uppercase">
            Connect · Reconcile · Grow
          </p>
        </aside>

        {/* Right Sign-in Form */}
        <section className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-7 lg:p-12">
          <div className="mx-auto w-full max-w-md">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#1B47DB] uppercase">
              Welcome Back
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#232E32] sm:text-3xl">
              Sign in to your account
            </h1>
            <p className="mt-1.5 text-sm text-[#232E32]/60">
              Enter your details to open the TrainInfo FinOps dashboard.
            </p>

            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-[#232E32]/80"
                  htmlFor="email"
                >
                  Email address
                </label>
                <div className="relative flex items-center">
                  <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#232E32]/40" />
                  <input
                    autoComplete="email"
                    id="email"
                    name="email"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    type="email"
                    value={email}
                    className="h-11 w-full rounded-xl border border-[#232E32]/14 bg-[#EBEBEC]/30 pl-10 pr-4 text-sm text-[#232E32] placeholder-[#232E32]/40 focus:border-[#1B47DB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1B47DB]/10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    className="text-xs font-semibold text-[#232E32]/80"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <button
                    className="text-xs font-semibold text-[#1B47DB] hover:underline"
                    onClick={() =>
                      setNotice(
                        'Password reset is not set up yet. Contact your administrator.',
                      )
                    }
                    type="button"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#232E32]/40" />
                  <input
                    autoComplete="current-password"
                    id="password"
                    name="password"
                    placeholder="Enter your password"
                    required
                    type={passwordVisible ? 'text' : 'password'}
                    className="h-11 w-full rounded-xl border border-[#232E32]/14 bg-[#EBEBEC]/30 pl-10 pr-12 text-sm text-[#232E32] placeholder-[#232E32]/40 focus:border-[#1B47DB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#1B47DB]/10"
                  />
                  <button
                    aria-label={
                      passwordVisible ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={passwordVisible}
                    onClick={() => setPasswordVisible((visible) => !visible)}
                    type="button"
                    className="absolute right-3 rounded-lg p-1 text-[#232E32]/50 hover:bg-[#EBEBEC] hover:text-[#232E32]"
                  >
                    {passwordVisible ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#232E32]/70">
                <input
                  name="remember"
                  type="checkbox"
                  className="h-4 w-4 rounded border-[#232E32]/25 accent-[#1B47DB]"
                />
                Keep me signed in
              </label>

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B47DB] text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(27,71,219,0.5)] transition-colors hover:bg-[#1539B5]"
              >
                Sign in
                <ArrowRight className="h-4 w-4" />
              </button>

              {notice && (
                <p
                  aria-live="polite"
                  role="status"
                  className="rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
                >
                  {notice}
                </p>
              )}
            </form>

            <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#EBEBEC]/55 px-3.5 py-2.5 text-xs text-[#232E32]/65">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B47DB]" />
              <span>Access is managed by your organization.</span>
            </div>
          </div>

          <footer className="mx-auto mt-8 flex w-full max-w-md items-center justify-between border-t border-[#232E32]/8 pt-4 text-xs text-[#232E32]/45">
            <span>© {currentYear} TrainInfo</span>
            <span>For authorized users</span>
          </footer>
        </section>
      </section>
    </main>
  )
}

export default LoginPage
