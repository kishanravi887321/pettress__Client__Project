// const apiBaseUrl = import.meta.env.DEV
//   ? import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:5000/api/v1'
//   : import.meta.env.VITE_API_BASE_URL_PRODUCTION?.trim()
//     || 'http://52.64.20.244:64321/api/v1'

const apiBaseUrl = 'http://52.64.20.244:64321/api/v1'
// const apiBaseUrl = 'http://localhost:5000/api/v1'

export type GoogleUser = {
  email: string
  profileUrl: string | null
}

type AuthResponse = {
  data: {
    user: GoogleUser
    accessToken: string
    accessTokenExpiresAt: string
  }
}

let accessToken: string | null = null
let refreshPromise: Promise<string> | null = null

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAuthResponse(value: unknown): value is AuthResponse {
  if (!isRecord(value) || !isRecord(value.data) || !isRecord(value.data.user)) {
    return false
  }

  return (
    typeof value.data.user.email === 'string'
    && typeof value.data.accessToken === 'string'
    && typeof value.data.accessTokenExpiresAt === 'string'
    && (
      typeof value.data.user.profileUrl === 'string'
      || value.data.user.profileUrl === null
    )
  )
}

async function parseAuthResponse(response: Response): Promise<AuthResponse> {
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
      : 'Authentication failed.'
    throw new Error(message)
  }

  if (!isAuthResponse(payload)) {
    throw new Error('The server returned an invalid authentication response.')
  }

  return payload
}

export async function loginUpdateByGoogle(credential: string): Promise<GoogleUser> {
  const response = await fetch(`${apiBaseUrl}/auth/google`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ credential }),
  })
  const result = await parseAuthResponse(response)
  accessToken = result.data.accessToken
  return result.data.user
}

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        })
        const result = await parseAuthResponse(response)
        accessToken = result.data.accessToken
        return accessToken
      } catch (error) {
        accessToken = null
        throw error
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

export async function authenticatedApiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const request = async (token: string) => {
    const headers = new Headers(init.headers)
    headers.set('authorization', `Bearer ${token}`)

    return fetch(`${apiBaseUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers,
    })
  }

  let token = accessToken ?? await refreshAccessToken()
  let response = await request(token)
  if (response.status === 401) {
    token = await refreshAccessToken()
    response = await request(token)
  }

  return response
}

export async function logoutFromBackend(): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null)
      const message = isRecord(payload)
        && isRecord(payload.error)
        && typeof payload.error.message === 'string'
        ? payload.error.message
        : 'Sign out failed.'
      throw new Error(message)
    }
  } finally {
    accessToken = null
  }
}

export function getAccessToken(): string | null {
  return accessToken
}
