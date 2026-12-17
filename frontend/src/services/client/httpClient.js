import axios from 'axios'

// Base API resolution:
// 1. In production (Vercel): Uses VITE_API_BASE_URL (e.g. https://virtualtune-api.onrender.com)
// 2. In local development: Falls back to '/api', proxied cleanly via Vite dev server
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
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach Bearer JWT token automatically to every outgoing request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('vt_auth_token') || sessionStorage.getItem('vt_auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, (error) => {
  return Promise.reject(error)
})

// Handle 401 Unauthorized & Subscription Read-Only errors globally
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response
      if (status === 401) {
        // Optional: dispatch event or handle token expiration
      } else if (status === 403 && (data?.error === 'SUBSCRIPTION_EXPIRED' || data?.error === 'SUBSCRIPTION_LOCKED')) {
        window.dispatchEvent(new CustomEvent('vt:subscription-readonly', {
          detail: { code: data.error, message: data.message }
        }))
      }
    }
    return Promise.reject(error)
  }
)

export default client

