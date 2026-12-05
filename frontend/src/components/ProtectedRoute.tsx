import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { getAccessToken, refreshAccessToken } from '../services/auth.api'

const userEmailKey = 'train-info-user-email'

function ProtectedRoute() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'unauthenticated'>(
    () => (getAccessToken() ? 'authenticated' : 'checking'),
  )

  useEffect(() => {
    if (getAccessToken()) {
      return
    }

    let isMounted = true
    refreshAccessToken()
      .then(() => {
        if (isMounted) {
          setStatus('authenticated')
        }
      })
      .catch(() => {
        if (isMounted) {
          sessionStorage.removeItem(userEmailKey)
          setStatus('unauthenticated')
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (status === 'checking') {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-[#232E32]/60">
        Checking sign-in...
      </main>
    )
  }

  if (status === 'unauthenticated') {
    return <Navigate replace to="/login" />
  }

  return <Outlet />
}

export default ProtectedRoute
