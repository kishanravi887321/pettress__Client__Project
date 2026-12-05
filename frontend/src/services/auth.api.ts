const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

export type GoogleUser = {
  email: string
  profileUrl: string | null
}

type GoogleLoginSuccess = {
  data: {
    user: GoogleUser
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isGoogleLoginSuccess(value: unknown): value is GoogleLoginSuccess {
  if (!isRecord(value) || !isRecord(value.data) || !isRecord(value.data.user)) {
    return false
  }

  return (
    typeof value.data.user.email === 'string'
    && (
      typeof value.data.user.profileUrl === 'string'
      || value.data.user.profileUrl === null
    )
  )
}

export async function loginUpdateByGoogle(credential: string): Promise<GoogleUser> {
  const response = await fetch(`${apiBaseUrl}/auth/google`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ credential }),
  })

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    const message = isRecord(payload)
      && isRecord(payload.error)
      && typeof payload.error.message === 'string'
      ? payload.error.message
      : 'Google sign-in failed.'
    throw new Error(message)
  }

  if (!isGoogleLoginSuccess(payload)) {
    throw new Error('The server returned an invalid sign-in response.')
  }

  return payload.data.user
}
