import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin, GoogleOAuthProvider, type CredentialResponse } from '@react-oauth/google'
import { CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import { Spinner } from './components/Loaders'
import { loginUpdateByGoogle } from './services/auth.api'

const currentYear = new Date().getFullYear()
const userEmailKey = 'train-info-user-email'
const googleClientId = '1003635529886-oilf2evc8i0mlu0cr4hieke4se4booe9.apps.googleusercontent.com'

function LoginPage() {
  const [notice, setNotice] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)
  const navigate = useNavigate()

  async function handleGoogleSuccess(response: CredentialResponse) {
    if (!response.credential) {
      setNotice('Google did not return a sign-in credential. Please try again.')
      return
    }

    setIsSigningIn(true)
    setNotice('')
    try {
      const user = await loginUpdateByGoogle(response.credential)
      sessionStorage.setItem(userEmailKey, user.email)
      navigate('/dashboard')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Google sign-in failed.')
    } finally {
      setIsSigningIn(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#EBEBEC] p-4 sm:p-6">
      <section
        aria-label="Business Desk Rale sign in"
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
                Business Desk Rale
              </span>
            </div>

            <div className="mt-10">
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#94B5E3] uppercase">
                Bookings & Agent Management
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug tracking-tight sm:text-[28px]">
                Manage bookings, agents, and business records in one place.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Track bookings, agent contacts, sales, expenses, and payments in one workspace.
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
                Booking and payment tracking
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#94B5E3]" />
                Agent directory and booking records
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#94B5E3]" />
                Software, VPS & IP expense and sales tracking
              </li>
            </ul>
          </div>

          <p className="mt-8 text-xs font-medium tracking-widest text-white/55 uppercase">
            Search · Book · Manage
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
              Continue securely with your Google account.
            </p>

            <div className="mt-7 space-y-4">
              {googleClientId ? (
                <GoogleOAuthProvider clientId={googleClientId}>
                  <div className="flex min-h-11 justify-center">
                    <GoogleLogin
                      onError={() => setNotice('Google sign-in failed. Please try again.')}
                      onSuccess={handleGoogleSuccess}
                      size="large"
                      text="signin_with"
                      theme="outline"
                      width="320"
                    />
                  </div>
                </GoogleOAuthProvider>
              ) : (
                <p className="rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]">
                  Google sign-in is not configured for this frontend.
                </p>
              )}

              {isSigningIn && (
                <div
                  aria-live="polite"
                  role="status"
                  className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[#1B47DB]/18 bg-[#1B47DB]/8 px-4 py-2 text-xs font-semibold text-[#1B47DB]"
                >
                  <Spinner className="h-3.5 w-3.5" />
                  <span>Verifying Google credentials…</span>
                </div>
              )}
              {notice && (
                <p
                  aria-live="polite"
                  role="alert"
                  className="rounded-xl bg-[#B26552]/12 px-3 py-2 text-xs font-medium text-[#B26552]"
                >
                  {notice}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#EBEBEC]/55 px-3.5 py-2.5 text-xs text-[#232E32]/65">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B47DB]" />
              <span>Your Google account is verified before sign-in.</span>
            </div>
          </div>

          <footer className="mx-auto mt-8 flex w-full max-w-md items-center justify-between border-t border-[#232E32]/8 pt-4 text-xs text-[#232E32]/45">
            <span>© {currentYear} Business Desk Rale</span>
            <span>For authorized users</span>
          </footer>
        </section>
      </section>
    </main>
  )
}

export default LoginPage
