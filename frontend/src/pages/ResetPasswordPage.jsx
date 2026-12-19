import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import AuthSplitLayout, {
  authInputClass,
  AuthFieldError,
  PasswordStrengthMeter
} from '../components/auth/AuthSplitLayout'
import { getEnglishApiError } from '../utils/authErrorMessages'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { logout } = useAuth()

  const token = searchParams.get('token') || ''

  const [validating, setValidating] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)
  const [tokenEmail, setTokenEmail] = useState('')
  const [validationError, setValidationError] = useState(null)

  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldError, setFieldError] = useState(null)
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const checkToken = async () => {
      if (!token) {
        setValidating(false)
        setTokenValid(false)
        setValidationError('Missing password reset token in URL.')
        return
      }
      setValidating(true)
      try {
        const res = await authApi.validateResetToken(token)
        if (!active) return
        if (res?.valid) {
          setTokenValid(true)
          setTokenEmail(res.email || '')
        } else {
          setTokenValid(false)
          setValidationError('Password reset link is invalid, expired, or has already been used.')
        }
      } catch (err) {
        if (!active) return
        setTokenValid(false)
        setValidationError(
          getEnglishApiError(err, 'Password reset link is invalid, expired, or has already been used.')
        )
      } finally {
        if (active) setValidating(false)
      }
    }
    void checkToken()
    return () => {
      active = false
    }
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !tokenValid) return
    setFieldError(null)
    setSubmitError(null)

    if (!newPassword || newPassword.length < 8) {
      setFieldError('New password must be at least 8 characters.')
      return
    }

    setSubmitting(true)
    try {
      const res = await authApi.resetPassword({ token, newPassword })
      const resolvedEmail = res?.email || tokenEmail || ''
      await logout()
      const query = new URLSearchParams({ reset: '1' })
      if (resolvedEmail) query.set('email', resolvedEmail)
      void navigate(`/login?${query.toString()}`, {
        replace: true,
        state: { email: resolvedEmail, passwordReset: true }
      })
    } catch (err) {
      setSubmitError(
        getEnglishApiError(err, 'Reset link has expired or is no longer valid.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout
      badgeText="Set New Password"
      title="Reset Account Password"
      subtitle="After updating your password, all active sessions on other devices will be signed out."
      footerSlot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/forgot-password" className="text-slate-600 dark:text-slate-300 hover:underline">
            Request a new link
          </Link>
          <Link to="/login" className="font-bold text-[#0213B2] dark:text-[#93C5FD] hover:underline">
            Sign In
          </Link>
        </div>
      }
    >
      {validating && (
        <div className="py-8 text-center space-y-3">
          <div className="w-9 h-9 mx-auto border-3 border-[#60A5FA] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-200">Validating your reset link...</p>
        </div>
      )}

      {!validating && !tokenValid && (
        <div className="space-y-4">
          <div className="p-4 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-start gap-2.5 leading-relaxed">
            <span className="material-symbols-outlined text-base shrink-0 mt-0.5">link_off</span>
            <span>{validationError}</span>
          </div>
          <Link
            to="/forgot-password"
            className="w-full h-12 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] flex items-center justify-center"
          >
            Request New Reset Link
          </Link>
        </div>
      )}

      {!validating && tokenValid && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {tokenEmail && (
            <div className="p-3 rounded-[12px] bg-[#1B1E2E] border border-white/15 text-xs text-slate-200">
              Account: <strong className="text-white">{tokenEmail}</strong>
            </div>
          )}

          {submitError && (
            <div className="p-3.5 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label htmlFor="reset-single-pwd" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
              New Password <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                id="reset-single-pwd"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  if (fieldError) setFieldError(null)
                  if (submitError) setSubmitError(null)
                }}
                placeholder="Enter new password (min 8 characters)"
                className={`${authInputClass(Boolean(fieldError))} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <AuthFieldError message={fieldError} />
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving Password...</span>
              </>
            ) : (
              <span>Save New Password</span>
            )}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  )
}
