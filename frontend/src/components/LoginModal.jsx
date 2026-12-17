import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const logoImg = '/images/logo.jpg'
const IS_DEV_MODE = import.meta.env.DEV

const DEMO_ACCOUNTS = [
  { label: 'Garage Owner', username: 'admin_garage', password: 'password123' },
  { label: 'Lead Technician', username: 'tech_lead', password: 'password123' },
  { label: 'Staff', username: 'tech_junior', password: 'password123' }
]

/**
 * LoginModal - Clean unified dark authentication modal in English.
 */
export default function LoginModal() {
  const navigate = useNavigate()
  const { loginModalOpen, closeLoginModal, login } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [showDemoAccounts, setShowDemoAccounts] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({ username: null, password: null })
  const [authError, setAuthError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (loginModalOpen) {
      const remembered = localStorage.getItem('vt_remember_username')
      if (remembered) {
        setUsername(remembered)
      }
      setFieldErrors({ username: null, password: null })
      setAuthError(null)
    }
  }, [loginModalOpen])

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

  const handlePickDemo = (account) => {
    setUsername(account.username)
    setPassword(account.password)
    setFieldErrors({ username: null, password: null })
    setAuthError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nextFieldErrors = {
      username: !username.trim() ? 'Please enter your username or email.' : null,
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
      const msg = res.message || 'Invalid username/email or password.'
      setAuthError(msg)
      setFieldErrors({
        username: null,
        password: msg
      })
    } else {
      setPassword('')
      setShowPassword(false)
      setShowDemoAccounts(false)
    }
  }

  const hasUsernameError = Boolean(fieldErrors.username || authError)
  const hasPasswordError = Boolean(fieldErrors.password || authError)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign In"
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
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150 cursor-default"
      />
      <div
        data-preserve-bg="true"
        data-no-global-intercept="true"
        className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden bg-[#12141E] text-white border border-white/10 shadow-2xl transition-all"
        style={{ boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.65)' }}
      >
        {/* Top-right Close (X) button */}
        <button
          type="button"
          data-no-global-intercept="true"
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <span className="material-symbols-outlined text-xl">close</span>
        </button>

        {/* Unified Dark Header + Centered Larger Logo */}
        <div className="pt-8 pb-4 px-6 text-center border-b border-white/10">
          <img
            src={logoImg}
            alt="VIRTUAL TUNE"
            className="h-14 w-auto mx-auto object-contain rounded-xl shadow-md border border-white/10"
          />
          <h2 className="mt-4 text-xl font-extrabold font-['Montserrat'] tracking-tight text-white">
            Sign In
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            VIRTUAL TUNE B2B Workshop Platform
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate data-no-global-intercept="true" className="p-6 space-y-4">
          {authError && !fieldErrors.password && (
            <div className="p-3 rounded-xl text-xs font-medium bg-red-500/15 border border-red-500/40 text-red-300 flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{authError}</span>
            </div>
          )}

          {/* Username or Email */}
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-semibold text-slate-200 mb-1.5 font-['Montserrat']">
              Username or Email
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-base">
                person
              </span>
              <input
                id="login-identifier"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (fieldErrors.username || authError) {
                    setFieldErrors(prev => ({ ...prev, username: null }))
                    setAuthError(null)
                  }
                }}
                placeholder="e.g. admin_garage or owner@garage.vn"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-[#1B1E2E] text-white placeholder-slate-500 border transition-all focus:outline-none ${
                  hasUsernameError
                    ? 'border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
                    : 'border-white/15 focus:border-[#60A5FA] focus:ring-2 focus:ring-[#60A5FA]/30'
                }`}
              />
            </div>
            {fieldErrors.username && (
              <p className="mt-1.5 text-[11px] text-red-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">error</span>
                <span>{fieldErrors.username}</span>
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-200 font-['Montserrat']">
                Password
              </label>
              <button
                type="button"
                onClick={() => handleNavigate('/forgot-password')}
                className="text-[11px] font-semibold text-[#60A5FA] hover:text-[#93C5FD] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-base">
                lock
              </span>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password || authError) {
                    setFieldErrors(prev => ({ ...prev, password: null }))
                    setAuthError(null)
                  }
                }}
                placeholder="••••••••"
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-xl bg-[#1B1E2E] text-white placeholder-slate-500 border transition-all focus:outline-none ${
                  hasPasswordError
                    ? 'border-red-500 focus:border-red-400 focus:ring-2 focus:ring-red-500/30'
                    : 'border-white/15 focus:border-[#60A5FA] focus:ring-2 focus:ring-[#60A5FA]/30'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-[11px] text-red-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">error</span>
                <span>{fieldErrors.password}</span>
              </p>
            )}
          </div>

          {/* Remember me & Dev-only Demo Account Picker */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label htmlFor="login-remember" className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                id="login-remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-white/25 bg-[#1B1E2E] text-[#0213B2] focus:ring-[#60A5FA] cursor-pointer"
              />
              <span>Remember me</span>
            </label>

            {IS_DEV_MODE && (
              <button
                type="button"
                onClick={() => setShowDemoAccounts(prev => !prev)}
                className="text-[11px] font-semibold text-slate-400 hover:text-[#60A5FA] transition-colors cursor-pointer underline-offset-2 hover:underline"
              >
                {showDemoAccounts ? 'Hide demo accounts' : 'Use demo account'}
              </button>
            )}
          </div>

          {/* Demo Account Chips — hidden in production builds */}
          {IS_DEV_MODE && showDemoAccounts && (
            <div className="p-3 rounded-xl bg-[#1B1E2E] border border-white/10 space-y-2">
              <p className="text-[11px] text-slate-400">
                Select a role to auto-fill credentials:
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handlePickDemo(acc)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 hover:bg-[#0213B2] text-slate-200 hover:text-white border border-white/15 hover:border-[#60A5FA] transition-all cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Full-width Primary Action */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl text-xs font-bold font-['Montserrat'] uppercase tracking-wider text-white bg-[#0213B2] hover:bg-[#0115BC] active:bg-[#06169B] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#0213B2]/30 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-base">login</span>
                <span>Sign In</span>
              </>
            )}
          </button>

          {/* Register Garage Link */}
          <div className="pt-3 border-t border-white/10 text-center">
            <p className="text-xs text-slate-400">
              New workshop?{' '}
              <button
                type="button"
                onClick={() => handleNavigate('/register')}
                className="font-bold text-[#60A5FA] hover:text-[#93C5FD] hover:underline cursor-pointer"
              >
                Register Garage (14-Day Free Trial)
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
