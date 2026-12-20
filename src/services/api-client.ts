import { AdminApiError, errorFromResponse } from './api-error'
import { getAdminAccessToken, updateAdminTokens } from './admin-session'
import { ADMIN_API_BASE_URL, resolveApiUrl } from './endpoints/base-url'
import { getFirebaseAdminIdToken } from './firebase-auth'

export { ADMIN_API_BASE_URL, resolveApiUrl }

interface AdminRequestOptions extends RequestInit {
  requireAuth?: boolean
  useSession?: boolean
  timeoutMs?: number
}

let refreshPromise: Promise<string | null> | null = null

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController()
  const cancel = () => controller.abort()
  const timer = setTimeout(cancel, timeoutMs)
  options.signal?.addEventListener('abort', cancel, { once: true })
  if (options.signal?.aborted) cancel()
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', cancel)
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    try {
      const idToken = await getFirebaseAdminIdToken(true)
      if (!idToken) return null
      updateAdminTokens(idToken)
      return idToken
    } finally {
      refreshPromise = null
    }
  })()
  return refreshPromise
}

export async function adminFetch(endpoint: string, options: AdminRequestOptions = {}): Promise<Response> {
  const { requireAuth = false, useSession = true, timeoutMs = 15000, ...requestOptions } = options
  const url = resolveApiUrl(endpoint)
  let token = useSession ? await getFirebaseAdminIdToken() : null
  if (useSession && token) updateAdminTokens(token)
  if (useSession && !token) token = await refreshAccessToken()
  if (useSession && !token) token = getAdminAccessToken()
  if (requireAuth && !token) {
    throw new AdminApiError('Sign in with a connected restaurant account to manage the menu.', 401)
  }

  const send = (access: string | null) => {
    const headers = new Headers(requestOptions.headers)
    if (!headers.has('Accept')) headers.set('Accept', 'application/json')
    if (requestOptions.body instanceof FormData) headers.delete('Content-Type')
    else if (requestOptions.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
    if (access) headers.set('Authorization', `Bearer ${access}`)
    return fetchWithTimeout(url, { ...requestOptions, headers }, timeoutMs)
  }

  let response: Response
  try {
    response = await send(token)
    if (useSession && response.status === 401) {
      const freshToken = await refreshAccessToken()
      if (freshToken) response = await send(freshToken)
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError' && requestOptions.signal?.aborted) throw error
    throw new AdminApiError('Cannot connect to the restaurant server. Check your connection and try again.')
  }
  return response
}

export async function adminRequest<T>(endpoint: string, options: AdminRequestOptions = {}): Promise<T> {
  const response = await adminFetch(endpoint, options)
  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => null)
  if (!response.ok) throw errorFromResponse(response.status, data)
  return data as T
}
