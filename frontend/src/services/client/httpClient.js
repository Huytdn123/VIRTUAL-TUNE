import axios from 'axios'

function resolveApiBase(rawBase) {
  let cleanBase = (rawBase || '').trim()
  while (cleanBase.endsWith('/')) {
    cleanBase = cleanBase.slice(0, -1)
  }
  if (!cleanBase) return '/api'
  return cleanBase.endsWith('/api') ? cleanBase : `${cleanBase}/api`
}

export const API_BASE = resolveApiBase(import.meta.env.VITE_API_BASE_URL)

export const ENABLE_MOCK = true

export const client = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach Bearer JWT token automatically from either localStorage or sessionStorage
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('vt_auth_token') || sessionStorage.getItem('vt_auth_token')
    if (token && !token.startsWith('VT-TOKEN-OFFLINE-')) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Handle 401 session expiration mid-use & 403 Subscription Read-Only errors globally
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response
      const reqUrl = error.config?.url || ''
      const hadToken = Boolean(
        localStorage.getItem('vt_auth_token') || sessionStorage.getItem('vt_auth_token')
      )

      if (
        status === 401 &&
        hadToken &&
        !reqUrl.includes('/auth/login') &&
        !reqUrl.includes('/auth/change-unverified-email')
      ) {
        window.dispatchEvent(
          new CustomEvent('vt:session-expired', {
            detail: { message: 'Your session expired or was revoked. Please sign in again.' }
          })
        )
      } else if (
        status === 403 &&
        (data?.error === 'SUBSCRIPTION_READ_ONLY' ||
          data?.error === 'SUBSCRIPTION_EXPIRED' ||
          data?.error === 'SUBSCRIPTION_LOCKED')
      ) {
        window.dispatchEvent(
          new CustomEvent('vt:subscription-readonly', {
            detail: {
              code: data.error,
              message: 'Garage is in read-only mode. Renew your subscription to unlock.'
            }
          })
        )
      }
    }
    return Promise.reject(error)
  }
)

export default client
