import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { openLoginModal } = useAuth()

  const token = searchParams.get('token') || ''
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError('Missing password reset token in URL.')
      return
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Confirmation password does not match.')
      return
    }

    setSubmitting(true)
    try {
      await authApi.resetPassword({
        token,
        newPassword,
        confirmPassword
      })
      setSuccessMsg('Your password has been reset successfully. You can now sign in with your new password.')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.response?.data?.message || 'Reset link is invalid or has expired.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleProceedLogin = () => {
    void navigate('/')
    openLoginModal()
  }

  return (
    <div className="min-h-[calc(100vh-64px)] py-12 px-4 sm:px-6 bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC] flex items-center justify-center transition-colors duration-200">
      <div
        className="w-full max-w-md rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-lg space-y-6"
        data-preserve-white="true"
      >
        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] dark:bg-[#1B1D28] border border-[#0213B2]/20 flex items-center justify-center text-[#0213B2] dark:text-[#60A5FA]">
            <span className="material-symbols-outlined text-2xl">key</span>
          </div>
          <h1 className="text-xl font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Set New Password
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            This link can only be used once. Choose a new password for your account.
          </p>
        </div>

        {!token && !successMsg && (
          <div className="p-3.5 rounded-xl text-xs font-medium bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 space-y-2">
            <p>No password reset token found in the URL.</p>
            <Link to="/forgot-password" className="inline-block font-bold underline">
              Request a new reset link here
            </Link>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl text-xs font-medium bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">error</span>
            <span>{error}</span>
          </div>
        )}

        {successMsg ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
              <span className="material-symbols-outlined text-base shrink-0 mt-0.5">check_circle</span>
              <span>{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleProceedLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer"
            >
              Sign In Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-new-pwd" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                New Password <span className="text-red-600">*</span>
              </label>
              <input
                id="reset-new-pwd"
                type="password"
                required
                minLength={6}
                disabled={!token}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2] focus:ring-1 focus:ring-[#0213B2] disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="reset-confirm-pwd" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Confirm New Password <span className="text-red-600">*</span>
              </label>
              <input
                id="reset-confirm-pwd"
                type="password"
                required
                minLength={6}
                disabled={!token}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2] focus:ring-1 focus:ring-[#0213B2] disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !token}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-base">verified_user</span>
              <span>{submitting ? 'Updating...' : 'Reset Password'}</span>
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-[#282A3A] flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="font-semibold text-slate-600 dark:text-slate-400 hover:text-[#0213B2] hover:underline">
            Request another link
          </Link>
          <button
            type="button"
            onClick={handleProceedLogin}
            className="font-semibold text-[#0213B2] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  )
}
