import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

function extractRelativePath(fullUrl) {
  try {
    const parsed = new URL(fullUrl)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return fullUrl
  }
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const { openLoginModal } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return

    setSubmitting(true)
    setError(null)
    setResult(null)

    try {
      const res = await authApi.forgotPassword({
        email: email.trim(),
        frontendOrigin: window.location.origin
      })
      setResult(res)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process password reset request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] py-12 px-4 sm:px-6 bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC] flex items-center justify-center transition-colors duration-200">
      <div
        className="w-full max-w-md rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-lg space-y-6"
        data-preserve-white="true"
      >
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] dark:bg-[#1B1D28] border border-[#0213B2]/20 flex items-center justify-center text-[#0213B2] dark:text-[#60A5FA]">
            <span className="material-symbols-outlined text-2xl">lock_reset</span>
          </div>
          <h1 className="text-xl font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Forgot Password
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            Enter your account email address. We will send a one-time password reset link valid for 30 minutes.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl text-xs font-medium bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">error</span>
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
              <span className="material-symbols-outlined text-base shrink-0 mt-0.5">mark_email_read</span>
              <span>If an account with that email exists, a one-time reset link has been sent (valid for {result.expiresInMinutes || 30} minutes).</span>
            </div>

            {result.devResetLink && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-amber-800 dark:text-amber-300">
                  <span className="material-symbols-outlined text-sm">developer_mode</span>
                  <span>Local Dev / Demo Email Preview</span>
                </div>
                <p className="text-[11px] text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                  Local dev mode: click the one-time reset link below to test immediately:
                </p>
                <Link
                  to={extractRelativePath(result.devResetLink)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                  <span>Open Reset Password Page</span>
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Account Email <span className="text-red-600">*</span>
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tuan.tran@autotune-saigon.vn"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2] focus:ring-1 focus:ring-[#0213B2]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-base">send</span>
            <span>{submitting ? 'Sending...' : 'Send Password Reset Link'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 dark:border-[#282A3A] flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              void navigate('/')
              openLoginModal()
            }}
            className="font-semibold text-[#0213B2] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Back to Sign In
          </button>
          <Link to="/register" className="font-semibold text-slate-600 dark:text-slate-400 hover:text-[#0213B2] hover:underline">
            Register Garage
          </Link>
        </div>
      </div>
    </div>
  )
}
