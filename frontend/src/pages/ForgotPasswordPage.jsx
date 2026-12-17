import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import AuthSplitLayout, {
  authInputClass,
  AuthFieldError,
  DevPreviewLinkBox
} from '../components/auth/AuthSplitLayout'
import { getEnglishApiError } from '../utils/authErrorMessages'

export default function ForgotPasswordPage() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [submitting, setSubmitting] = useState(false)
  const [fieldError, setFieldError] = useState(null)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || cooldown > 0) return

    const trimmed = email.trim()
    if (!trimmed || !trimmed.includes('@')) {
      setFieldError('Please enter a valid email address.')
      return
    }

    setFieldError(null)
    setError(null)
    setSubmitting(true)

    try {
      const res = await authApi.forgotPassword({
        email: trimmed,
        frontendOrigin: window.location.origin
      })
      setResult(res)
      setCooldown(60)
    } catch (err) {
      const data = err.response?.data || {}
      if (data.retryAfterSeconds) {
        setCooldown(Number(data.retryAfterSeconds))
      }
      setError(getEnglishApiError(err, 'Could not process password reset request. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout
      badgeText="Account Recovery"
      title="Forgot Password"
      subtitle="Enter your account email address. If an account exists, we will send a single-use password reset link valid for 30 minutes."
      footerSlot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/login" className="font-bold text-[#0213B2] dark:text-[#93C5FD] hover:underline">
            Back to Sign In
          </Link>
          <Link to="/register" className="text-slate-600 dark:text-slate-300 hover:underline">
            Register Garage
          </Link>
        </div>
      }
    >
      {error && (
        <div className="p-3.5 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-base shrink-0">error</span>
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-[12px] bg-emerald-950/60 border border-emerald-400/40 text-emerald-200 text-xs flex items-start gap-2.5 leading-relaxed">
            <span className="material-symbols-outlined text-base shrink-0 mt-0.5">mark_email_read</span>
            <span>
              If an account with that email exists, a single-use password reset link has been sent (valid for {result.expiresInMinutes || 30} minutes).
            </span>
          </div>

          <DevPreviewLinkBox
            link={result.devResetLink}
            label="Open Reset Password Page (Dev)"
          />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="forgot-email-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
            Account Email <span className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="forgot-email-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldError) setFieldError(null)
              if (error) setError(null)
            }}
            placeholder="e.g. tuan.tran@autotune-saigon.vn"
            className={authInputClass(Boolean(fieldError))}
          />
          <AuthFieldError message={fieldError} />
        </div>

        <button
          type="submit"
          disabled={submitting || cooldown > 0}
          className="w-full h-12 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Sending Link...</span>
            </>
          ) : cooldown > 0 ? (
            <span>Resend in ({cooldown}s)</span>
          ) : (
            <span>Send Password Reset Link</span>
          )}
        </button>
      </form>
    </AuthSplitLayout>
  )
}
