import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { resolveGarageAssetUrl } from '../services/api'
import { authInputClass, AuthFieldError } from './auth/AuthSplitLayout'
import { getEnglishCodeMessage } from '../utils/authErrorMessages'

const logoImg = '/images/logo.jpg'
const SHOW_DEMO_ACCOUNTS =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_ACCOUNTS === 'true'

const DEMO_ACCOUNTS = [
  { label: 'Garage Owner (Starter)', username: 'owner_starter', password: 'password123' },
  { label: 'Garage Owner (Pro)', username: 'admin_garage', password: 'password123' },
  { label: 'Garage Owner (Business)', username: 'owner_business', password: 'password123' },
  { label: 'Lead Technician', username: 'tech_lead', password: 'password123' },
  { label: 'Sales Staff', username: 'sales_staff', password: 'password123' },
  { label: 'Tech Staff', username: 'tech_junior', password: 'password123' }
]

/**
 * LoginModal - Re-authentication overlay shown only when a session expires mid-use.
 */
export default function LoginModal() {
  const navigate = useNavigate()
  const { loginModalOpen, sessionExpiredReason, closeLoginModal, login, currentUser, garage } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [showDemoAccounts, setShowDemoAccounts] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({ username: null, password: null })
  const [authError, setAuthError] = useState(null)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockoutSeconds, setLockoutSeconds] = useState(0)
  const [loading, setLoading] = useState(false)

  const hasCustomGarageLogo = Boolean(
    currentUser && garage?.logoUrl && !garage.logoUrl.endsWith('/images/logo.jpg')
  )
  const workshopDisplayName = currentUser ? (garage?.displayName || garage?.garageName) : null
  const hidePlatformBrand = Boolean(currentUser && garage?.hidePlatformBrandAllowed && garage?.hidePlatformBrand)

  useEffect(() => {
    if (loginModalOpen) {
      const remembered = localStorage.getItem('vt_remember_username')
      if (remembered) {
        setUsername(remembered)
      }
      setFieldErrors({ username: null, password: null })
      setAuthError(null)
      setFailedAttempts(0)
    }
  }, [loginModalOpen])

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [lockoutSeconds])

  if (!loginModalOpen) return null

  const handleClose = (e) => {
    if (e) e.stopPropagation()
    setFieldErrors({ username: null, password: null })
    setAuthError(null)
    setShowPassword(false)
    closeLoginModal()
  }

  const handleNavigate = (path) => {
    handleClose()
    void navigate(path)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading || lockoutSeconds > 0) return

    const nextFieldErrors = {
      username: !username.trim() ? 'Please enter your email or username.' : null,
      password: !password ? 'Please enter your password.' : null
    }
    setFieldErrors(nextFieldErrors)
    setAuthError(null)

    if (nextFieldErrors.username || nextFieldErrors.password) {
      return
    }

    setLoading(true)
    const res = await login(username, password, rememberMe)
    setLoading(false)

    if (!res.success) {
      if (res.code === 'EMAIL_NOT_VERIFIED') {
        const targetEmail = res.email || username.trim()
        handleNavigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`)
        return
      }
      if (res.failedAttempts) {
        setFailedAttempts(res.failedAttempts)
      } else {
        setFailedAttempts((prev) => prev + 1)
      }
      if (res.code === 'ACCOUNT_TEMP_LOCKED' && res.retryAfterSeconds) {
        setLockoutSeconds(Number(res.retryAfterSeconds))
      }
      setAuthError(
        getEnglishCodeMessage(res.code, res.retryAfterSeconds, 'Incorrect email or password.')
      )
    } else {
      setPassword('')
      setShowPassword(false)
      setShowDemoAccounts(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session Expired Sign In"
      data-no-global-intercept="true"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleClose(e)
      }}
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 select-none"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close modal backdrop"
        data-no-global-intercept="true"
        onClick={handleClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm cursor-default"
      />
      <div
        data-preserve-bg="true"
        data-no-global-intercept="true"
        className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden bg-[#12141E] text-white border border-white/15 shadow-2xl"
      >
        <div
          className="relative pt-6 pb-4 px-6 text-center border-b"
          style={{
            backgroundColor: 'var(--vt-brand-primary)',
            color: 'var(--vt-brand-contrast)',
            borderColor: 'var(--vt-brand-nav-divider)',
          }}
        >
          <button
            type="button"
            data-no-global-intercept="true"
            onClick={handleClose}
            className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-lg opacity-80 hover:opacity-100 hover:bg-black/10 transition-colors cursor-pointer"
            style={{ color: 'var(--vt-brand-contrast)' }}
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>

          {hasCustomGarageLogo ? (
            <img
              src={resolveGarageAssetUrl(garage.logoUrl)}
              crossOrigin="anonymous"
              alt={`${workshopDisplayName || 'Workshop'} Logo`}
              className="h-12 max-w-[180px] w-auto mx-auto object-contain rounded-xl"
            />
          ) : !hidePlatformBrand ? (
            <img
              src={logoImg}
              alt="VIRTUAL TUNE"
              className="h-12 w-auto mx-auto object-contain rounded-xl border border-white/15"
            />
          ) : null}
          <h2 className="mt-3 text-lg font-extrabold font-['Montserrat']">
            {sessionExpiredReason ? 'Session Expired' : 'Sign In'}
          </h2>
          <p className="mt-1 text-xs opacity-85">
            {sessionExpiredReason || workshopDisplayName || 'Please sign in again to continue on this page.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate data-no-global-intercept="true" className="p-6 space-y-4">
          {lockoutSeconds > 0 && (
            <div className="p-3 rounded-[12px] text-xs bg-amber-950/60 border border-amber-400/40 text-amber-200 flex items-center justify-between">
              <span>Temporarily locked:</span>
              <span className="font-mono font-bold">{lockoutSeconds}s</span>
            </div>
          )}

          {authError && lockoutSeconds === 0 && (
            <div className="p-3 rounded-[12px] text-xs bg-red-950/60 border border-red-400/40 text-red-200 flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{authError}</span>
            </div>
          )}

          <div>
            <label htmlFor="modal-login-id" className="block text-xs font-semibold text-slate-100 mb-1.5">
              Email or Username
            </label>
            <input
              id="modal-login-id"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setFieldErrors((prev) => ({ ...prev, username: null }))
                setAuthError(null)
              }}
              placeholder="e.g. owner@workshop.vn"
              className={authInputClass(Boolean(fieldErrors.username || authError))}
            />
            <AuthFieldError message={fieldErrors.username} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="modal-login-pwd" className="block text-xs font-semibold text-slate-100">
                Password
              </label>
              <button
                type="button"
                onClick={() => handleNavigate('/forgot-password')}
                className={`text-xs font-semibold cursor-pointer ${
                  failedAttempts >= 2 ? 'text-amber-300 underline font-bold' : 'text-[#93C5FD] hover:underline'
                }`}
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                id="modal-login-pwd"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setFieldErrors((prev) => ({ ...prev, password: null }))
                  setAuthError(null)
                }}
                placeholder="Enter password"
                className={`${authInputClass(Boolean(fieldErrors.password || authError))} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-300 hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <AuthFieldError message={fieldErrors.password} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <label htmlFor="modal-remember" className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                id="modal-remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-[#0213B2] cursor-pointer"
              />
              <span>Remember me</span>
            </label>

            {SHOW_DEMO_ACCOUNTS && (
              <button
                type="button"
                onClick={() => setShowDemoAccounts((prev) => !prev)}
                className="text-xs font-semibold text-[#93C5FD] hover:text-white underline cursor-pointer"
              >
                Use demo account
              </button>
            )}
          </div>

          {SHOW_DEMO_ACCOUNTS && showDemoAccounts && (
            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-[12px] bg-[#1B1E2E] border border-white/15">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username)
                    setPassword(acc.password)
                    setAuthError(null)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#0213B2] text-xs text-white cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || lockoutSeconds > 0}
            className="w-full h-12 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Continue Session</span>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
