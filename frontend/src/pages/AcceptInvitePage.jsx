import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth, resolveRoleLandingPath } from '../contexts/AuthContext'
import AuthSplitLayout, {
  authInputClass,
  AuthFieldError,
  PasswordStrengthMeter
} from '../components/auth/AuthSplitLayout'
import { getEnglishApiError } from '../utils/authErrorMessages'

const ROLE_NAMES = {
  LEAD_TECHNICIAN: 'Lead Technician',
  STAFF: 'Staff'
}

const WORK_GROUP_NAMES = {
  SALES: 'Sales',
  TECHNICIAN: 'Technician'
}

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { adoptAuthSession } = useAuth()

  const token = searchParams.get('token') || ''

  const [validating, setValidating] = useState(true)
  const [inviteInfo, setInviteInfo] = useState(null)
  const [validationError, setValidationError] = useState(null)

  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldError, setFieldError] = useState(null)
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const checkInvite = async () => {
      if (!token) {
        setValidating(false)
        setValidationError('Missing invitation token in URL.')
        return
      }
      setValidating(true)
      try {
        const res = await authApi.validateInvitation(token)
        if (!active) return
        if (res?.valid) {
          setInviteInfo(res)
        } else {
          setValidationError('Invitation is invalid or has expired.')
        }
      } catch (err) {
        if (!active) return
        setValidationError(
          getEnglishApiError(err, 'Invitation expired after 7 days, was cancelled, or has already been used.')
        )
      } finally {
        if (active) setValidating(false)
      }
    }
    void checkInvite()
    return () => {
      active = false
    }
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !inviteInfo) return
    setFieldError(null)
    setSubmitError(null)

    if (!password || password.length < 8) {
      setFieldError('Password must be at least 8 characters.')
      return
    }

    setSubmitting(true)
    try {
      const res = await authApi.acceptInvitation({ token, password })
      if (res?.success && res?.token && res?.user) {
        adoptAuthSession(res.token, res.user, true)
        void navigate(resolveRoleLandingPath(res.user), { replace: true })
      } else {
        void navigate(`/login?email=${encodeURIComponent(inviteInfo.email || '')}`, { replace: true })
      }
    } catch (err) {
      setSubmitError(getEnglishApiError(err, 'Could not activate invitation. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout
      badgeText="Workshop Staff Invitation"
      title="Activate Your Staff Account"
      subtitle="Set your personal password to verify your email and join your workshop on VIRTUAL TUNE."
      footerSlot={
        <div className="flex items-center justify-between">
          <span>Already activated your account?</span>
          <Link to="/login" className="font-bold text-[#93C5FD] hover:text-white underline">
            Sign In
          </Link>
        </div>
      }
    >
      {validating && (
        <div className="py-8 text-center space-y-3">
          <div className="w-9 h-9 mx-auto border-3 border-[#60A5FA] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-200">Validating your workshop invitation...</p>
        </div>
      )}

      {!validating && !inviteInfo && (
        <div className="space-y-4">
          <div className="p-4 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-start gap-2.5 leading-relaxed">
            <span className="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
            <span>{validationError}</span>
          </div>
          <p className="text-xs text-slate-300">
            Please contact your Garage Owner to resend a fresh email invitation.
          </p>
        </div>
      )}

      {!validating && inviteInfo && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="p-4 rounded-[12px] bg-[#1B1E2E] border border-white/15 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Workshop:</span>
              <strong className="text-white">{inviteInfo.garageName}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Full Name:</span>
              <strong className="text-white">{inviteInfo.fullName}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Email:</span>
              <strong className="text-white">{inviteInfo.email}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Role &amp; Work Group:</span>
              <strong className="text-[#93C5FD]">
                {ROLE_NAMES[inviteInfo.role] || inviteInfo.role} ·{' '}
                {WORK_GROUP_NAMES[inviteInfo.workGroup] || inviteInfo.workGroup}
              </strong>
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label htmlFor="invite-password" className="block text-xs font-semibold text-slate-100 mb-1.5">
              Create Your Password <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                id="invite-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldError) setFieldError(null)
                  if (submitError) setSubmitError(null)
                }}
                placeholder="At least 8 characters"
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
            <PasswordStrengthMeter password={password} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Activating Account...</span>
              </>
            ) : (
              <span>Activate &amp; Start Working</span>
            )}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  )
}
