import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { getAccessToken, refreshAccessToken } from '../services/auth.api'
import { PageLoadingScreen } from './Loaders'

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
    return <PageLoadingScreen label="Checking sign-in…" />
  }

  if (status === 'unauthenticated') {
    return <Navigate replace to="/login" />
  }

  return <Outlet />
}

export default ProtectedRoute
