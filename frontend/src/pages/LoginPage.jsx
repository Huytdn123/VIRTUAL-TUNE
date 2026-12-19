import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth, resolveRoleLandingPath } from '../contexts/AuthContext'
import AuthSplitLayout, { authInputClass, AuthFieldError } from '../components/auth/AuthSplitLayout'
import { getEnglishCodeMessage } from '../utils/authErrorMessages'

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

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { login, isAuthenticated, currentUser } = useAuth()

  const prefilledEmail =
    searchParams.get('email') ||
    location.state?.email ||
    localStorage.getItem('vt_remember_username') ||
    ''

  const hasPasswordResetBanner =
    searchParams.get('reset') === '1' ||
    Boolean(location.state?.passwordReset) ||
    Boolean(location.state?.passwordChanged)

  const [identifier, setIdentifier] = useState(prefilledEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [showDemoPicker, setShowDemoPicker] = useState(false)

  const [fieldErrors, setFieldErrors] = useState({ identifier: null, password: null })
  const [authError, setAuthError] = useState(null)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockoutSeconds, setLockoutSeconds] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      const fromPath = location.state?.from
      const target =
        fromPath && !fromPath.startsWith('/login') && !fromPath.startsWith('/register')
          ? fromPath
          : resolveRoleLandingPath(currentUser)
      void navigate(target, { replace: true })
    }
  }, [isAuthenticated, currentUser, location.state, navigate])

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [lockoutSeconds])

  const handlePickDemo = (demo) => {
    setIdentifier(demo.username)
    setPassword(demo.password)
    setFieldErrors({ identifier: null, password: null })
    setAuthError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || lockoutSeconds > 0) return

    const nextErrors = {
      identifier: !identifier.trim() ? 'Please enter your email or username.' : null,
      password: !password ? 'Please enter your password.' : null
    }
    setFieldErrors(nextErrors)
    setAuthError(null)

    if (nextErrors.identifier || nextErrors.password) {
      return
    }

    setSubmitting(true)
    const res = await login(identifier, password, rememberMe)
    setSubmitting(false)

    if (!res.success) {
      if (res.code === 'EMAIL_NOT_VERIFIED') {
        const targetEmail = res.email || identifier.trim()
        void navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`, { replace: true })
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
      return
    }

    const fromPath = location.state?.from
    const destination =
      fromPath && !fromPath.startsWith('/login') && !fromPath.startsWith('/register')
        ? fromPath
        : resolveRoleLandingPath(res.user)
    void navigate(destination, { replace: true })
  }

  const emphasizeForgotPassword = failedAttempts >= 2

  return (
    <AuthSplitLayout
      badgeText="Workshop Portal Sign In"
      title="Sign in to VIRTUAL TUNE"
      subtitle="Manage 3D builds, quotations, work orders, and workshop clients."
      footerSlot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>New workshop on VIRTUAL TUNE?</span>
          <Link
            to="/register"
            className="font-bold text-[#0213B2] dark:text-[#93C5FD] hover:underline underline-offset-4"
          >
            Start 14-day free trial
          </Link>
        </div>
      }
    >
      {hasPasswordResetBanner && (
        <div className="p-3.5 rounded-[12px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-400/40 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2.5">
          <span className="material-symbols-outlined text-base shrink-0">check_circle</span>
          <span>
            <strong>Password updated.</strong> Please sign in with your new password.
          </span>
        </div>
      )}

      {lockoutSeconds > 0 && (
        <div className="p-3.5 rounded-[12px] bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-400/40 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">timer</span>
            <span>Too many failed attempts. Please try again in:</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-200/70 dark:bg-amber-500/20 font-mono font-bold shrink-0">
            {lockoutSeconds}s
          </span>
        </div>
      )}

      {authError && lockoutSeconds === 0 && (
        <div className="p-3.5 rounded-[12px] bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-400/40 text-red-700 dark:text-red-200 text-xs flex items-start gap-2.5">
          <span className="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-page-identifier"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5"
          >
            Email or Username
          </label>
          <input
            id="login-page-identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value)
              if (fieldErrors.identifier || authError) {
                setFieldErrors((prev) => ({ ...prev, identifier: null }))
                setAuthError(null)
              }
            }}
            placeholder="e.g. owner@workshop.vn or owner_starter"
            className={authInputClass(Boolean(fieldErrors.identifier || authError))}
          />
          <AuthFieldError message={fieldErrors.identifier} />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-page-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-100"
            >
              Password
            </label>
            <Link
              to={`/forgot-password${identifier.includes('@') ? `?email=${encodeURIComponent(identifier.trim())}` : ''}`}
              className={`text-xs font-semibold transition-all ${
                emphasizeForgotPassword
                  ? 'px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-400/20 text-amber-900 dark:text-amber-200 border border-amber-400/60 underline'
                  : 'text-[#0213B2] dark:text-[#93C5FD] hover:underline'
              }`}
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-page-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (fieldErrors.password || authError) {
                  setFieldErrors((prev) => ({ ...prev, password: null }))
                  setAuthError(null)
                }
              }}
              placeholder="Enter your password"
              className={`${authInputClass(Boolean(fieldErrors.password || authError))} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          <AuthFieldError message={fieldErrors.password} />
        </div>

        {emphasizeForgotPassword && (
          <div className="p-3 rounded-[12px] bg-[#1B1E2E] border border-amber-400/35 text-xs text-slate-200 flex items-center justify-between gap-2">
            <span>Trouble signing in?</span>
            <Link
              to={`/forgot-password${identifier.includes('@') ? `?email=${encodeURIComponent(identifier.trim())}` : ''}`}
              className="font-bold text-amber-200 hover:text-white underline shrink-0"
            >
              Reset password via email
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <label
            htmlFor="login-page-remember"
            className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <input
              id="login-page-remember"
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
              onClick={() => setShowDemoPicker((prev) => !prev)}
              className="text-xs font-semibold text-[#0213B2] dark:text-[#93C5FD] hover:underline cursor-pointer"
            >
              {showDemoPicker ? 'Hide demo accounts' : 'Use demo account'}
            </button>
          )}
        </div>

        {SHOW_DEMO_ACCOUNTS && showDemoPicker && (
          <div className="p-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1E2E] border border-slate-200 dark:border-white/15 space-y-2">
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Quick-fill a demo role:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  data-preserve-white="true"
                  onClick={() => handlePickDemo(acc)}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-white dark:bg-white/10 dark:hover:bg-white/10 text-xs font-medium text-slate-800 hover:text-slate-900 dark:text-white dark:hover:text-white border border-slate-200 hover:border-slate-400 dark:border-white/15 dark:hover:border-white/35 transition-colors cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || lockoutSeconds > 0}
          className="w-full h-12 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Signing in...</span>
            </>
          ) : lockoutSeconds > 0 ? (
            <span>Locked ({lockoutSeconds}s)</span>
          ) : (
            <span>Sign In</span>
          )}
        </button>
      </form>
    </AuthSplitLayout>
  )
}
