import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import AuthSplitLayout, {
  authInputClass,
  AuthFieldError,
  PasswordStrengthMeter
} from '../components/auth/AuthSplitLayout'
import { getEnglishApiError, getEnglishCodeMessage } from '../utils/authErrorMessages'

function isValidEmailAddress(email) {
  if (!email || email.includes(' ')) return false
  const atIdx = email.indexOf('@')
  if (atIdx <= 0 || atIdx !== email.lastIndexOf('@')) return false
  const domain = email.slice(atIdx + 1)
  const dotIdx = domain.lastIndexOf('.')
  return dotIdx > 0 && dotIdx < domain.length - 1
}

function isValidVnPhone(phone) {
  const normalized = phone.replaceAll(/[\s.-]/g, '')
  let digits = null
  if (normalized.startsWith('+84')) {
    digits = normalized.slice(3)
  } else if (normalized.startsWith('0')) {
    digits = normalized.slice(1)
  }
  if (!digits || digits.length < 8 || digits.length > 10) return false
  return [...digits].every((ch) => ch >= '0' && ch <= '9')
}

function validateSingleField(field, value) {
  const trimmed = (value || '').trim()
  switch (field) {
    case 'garageName':
      return !trimmed ? 'Please enter your garage name.' : null
    case 'ownerFullName':
      return !trimmed ? 'Please enter the owner full name.' : null
    case 'email':
      if (!trimmed) return 'Please enter an email address.'
      return isValidEmailAddress(trimmed) ? null : 'Invalid email address format.'
    case 'phone':
      if (!trimmed) return 'Please enter a phone number.'
      return isValidVnPhone(trimmed) ? null : 'Invalid phone number (e.g. 0901234567).'
    case 'password':
      if (!value) return 'Please enter a password.'
      return value.length >= 8 ? null : 'Password must be at least 8 characters.'
    default:
      return null
  }
}

function PolicyConsentModal({ onClose, onAgree }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Terms of Use and Personal Data Protection Policy"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close terms modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm cursor-default"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#12141E] border border-white/15 p-6 text-slate-200 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-base font-bold font-['Montserrat'] text-white">
            Terms of Use &amp; Personal Data Protection Policy
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>
        <div className="text-xs leading-relaxed space-y-3 text-slate-200 max-h-80 overflow-y-auto pr-1">
          <p>
            Pursuant to Vietnam&apos;s{' '}
            <strong className="text-white">Personal Data Protection Law 2025 (Law No. 91/2025/QH15)</strong> and{' '}
            <strong className="text-white">Decree No. 356/2025/NĐ-CP</strong> detailing the implementation of the Law on Personal Data Protection:
          </p>
          <p>
            <strong className="text-white">1. Purpose &amp; Scope of Processing:</strong> VIRTUAL TUNE collects the owner/staff full name, email address, phone number, and workshop name to verify accounts, provide 3D visualization and workshop management services, and send security notifications.
          </p>
          <p>
            <strong className="text-white">2. Security &amp; Data Isolation:</strong> Passwords are hashed using BCrypt; verification and password-reset tokens are stored as single-use SHA-256 hashes; operational data is isolated per garage.
          </p>
          <p>
            <strong className="text-white">3. Data Subject Rights:</strong> You have the right to be informed, give or withdraw consent, access, rectify, or request deletion of your personal data under Law No. 91/2025/QH15 and Decree 356/2025/NĐ-CP.
          </p>
        </div>
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onAgree}
            className="h-10 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold cursor-pointer"
          >
            I Agree &amp; Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default function RegisterGaragePage() {
  const navigate = useNavigate()
  const { registerGarage } = useAuth()

  const [form, setForm] = useState({
    garageName: '',
    ownerFullName: '',
    email: '',
    phone: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [agreedTerms, setAgreedTerms] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [checkingEmail, setCheckingEmail] = useState(false)
  const [duplicateState, setDuplicateState] = useState(null)
  const [resendingUnverified, setResendingUnverified] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [policyModalOpen, setPolicyModalOpen] = useState(false)

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }))
    }
    if (field === 'email') {
      setDuplicateState(null)
    }
    if (submitError) setSubmitError(null)
  }

  const handleBlur = async (field) => {
    const basicErr = validateSingleField(field, form[field])
    setFieldErrors((prev) => ({ ...prev, [field]: basicErr }))

    if (field === 'email' && !basicErr) {
      setCheckingEmail(true)
      try {
        const res = await authApi.checkEmail(form.email.trim())
        if (res?.exists) {
          if (res.verified) {
            setDuplicateState('VERIFIED')
            setFieldErrors((prev) => ({
              ...prev,
              email: 'This email is already registered and verified.'
            }))
          } else {
            setDuplicateState('UNVERIFIED')
            setFieldErrors((prev) => ({
              ...prev,
              email: 'This email is registered but not yet verified.'
            }))
          }
        } else {
          setDuplicateState(null)
        }
      } catch {
        // Ignore transient blur network check errors; submit validates server-side
      } finally {
        setCheckingEmail(false)
      }
    }
  }

  const handleResendForExistingUnverified = async () => {
    const cleanEmail = form.email.trim()
    if (!cleanEmail || resendingUnverified) return
    setResendingUnverified(true)
    setSubmitError(null)
    try {
      const res = await authApi.resendVerification({
        email: cleanEmail,
        frontendOrigin: window.location.origin
      })
      sessionStorage.setItem(
        'vt_pending_verify',
        JSON.stringify({
          email: cleanEmail,
          garageName: res.garageName || form.garageName.trim(),
          devVerificationLink: res.devVerificationLink || null,
          cooldownSeconds: 60
        })
      )
      void navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}`)
    } catch (err) {
      const data = err.response?.data || {}
      if (data.code === 'RATE_LIMITED') {
        sessionStorage.setItem(
          'vt_pending_verify',
          JSON.stringify({
            email: cleanEmail,
            garageName: form.garageName.trim(),
            cooldownSeconds: data.retryAfterSeconds || 60
          })
        )
        void navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}`)
        return
      }
      setSubmitError(getEnglishApiError(err, 'Could not resend verification link. Please try again.'))
    } finally {
      setResendingUnverified(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitError(null)

    const nextErrors = {
      garageName: validateSingleField('garageName', form.garageName),
      ownerFullName: validateSingleField('ownerFullName', form.ownerFullName),
      email: validateSingleField('email', form.email) || fieldErrors.email || null,
      phone: validateSingleField('phone', form.phone),
      password: validateSingleField('password', form.password),
      terms: agreedTerms
        ? null
        : 'Please agree to the Terms of Use and Personal Data Protection Policy.'
    }
    setFieldErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setSubmitting(true)
    const res = await registerGarage({
      garageName: form.garageName.trim(),
      ownerFullName: form.ownerFullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      acceptedTerms: true,
      frontendOrigin: window.location.origin
    })
    setSubmitting(false)

    if (!res.success) {
      const enMsg = getEnglishCodeMessage(res.code, null, res.message)
      if (res.code === 'EMAIL_ALREADY_VERIFIED') {
        setDuplicateState('VERIFIED')
        setFieldErrors((prev) => ({ ...prev, email: enMsg }))
        return
      }
      if (res.code === 'EMAIL_UNVERIFIED_EXISTS') {
        setDuplicateState('UNVERIFIED')
        setFieldErrors((prev) => ({ ...prev, email: enMsg }))
        return
      }
      setSubmitError(enMsg || 'Could not complete registration. Please check your connection and try again.')
      return
    }

    sessionStorage.setItem(
      'vt_pending_verify',
      JSON.stringify({
        email: res.email || form.email.trim(),
        garageName: res.garageName || form.garageName.trim(),
        devVerificationLink: res.devVerificationLink || null,
        cooldownSeconds: 60
      })
    )
    void navigate(`/verify-email?email=${encodeURIComponent(res.email || form.email.trim())}`)
  }

  return (
    <AuthSplitLayout
      badgeText="14-Day Free Trial"
      title="Register your garage on VIRTUAL TUNE"
      subtitle="You will be the Garage Owner with full workshop control. Your 14-day Pro trial starts once you verify your email."
      footerSlot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Already have a workshop account?</span>
          <Link
            to="/login"
            className="font-bold text-[#0213B2] dark:text-[#93C5FD] hover:underline underline-offset-4"
          >
            Sign in now
          </Link>
        </div>
      }
    >
      {policyModalOpen && (
        <PolicyConsentModal
          onClose={() => setPolicyModalOpen(false)}
          onAgree={() => {
            setAgreedTerms(true)
            setFieldErrors((prev) => ({ ...prev, terms: null }))
            setPolicyModalOpen(false)
          }}
        />
      )}

      {submitError && (
        <div className="p-3.5 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-start gap-2.5">
          <span className="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="reg-garage-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
            Garage Name <span className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="reg-garage-name"
            type="text"
            value={form.garageName}
            onChange={(e) => handleChange('garageName', e.target.value)}
            onBlur={() => void handleBlur('garageName')}
            placeholder="e.g. Hanoi Performance Tuning"
            className={authInputClass(Boolean(fieldErrors.garageName))}
          />
          <AuthFieldError message={fieldErrors.garageName} />
        </div>

        <div>
          <label htmlFor="reg-owner-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
            Owner Full Name <span className="text-red-500 dark:text-red-400">*</span>
          </label>
          <input
            id="reg-owner-name"
            type="text"
            value={form.ownerFullName}
            onChange={(e) => handleChange('ownerFullName', e.target.value)}
            onBlur={() => void handleBlur('ownerFullName')}
            placeholder="e.g. Nguyen Van Minh"
            className={authInputClass(Boolean(fieldErrors.ownerFullName))}
          />
          <AuthFieldError message={fieldErrors.ownerFullName} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
              Owner Email <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                onBlur={() => void handleBlur('email')}
                placeholder="minh@workshop.vn"
                className={authInputClass(Boolean(fieldErrors.email))}
              />
              {checkingEmail && (
                <span className="w-4 h-4 border-2 border-[#60A5FA] border-t-transparent rounded-full animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
              )}
            </div>
            <AuthFieldError message={fieldErrors.email} />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
              Phone Number <span className="text-red-500 dark:text-red-400">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              onBlur={() => void handleBlur('phone')}
              placeholder="0901234567"
              className={authInputClass(Boolean(fieldErrors.phone))}
            />
            <AuthFieldError message={fieldErrors.phone} />
          </div>
        </div>

        {duplicateState === 'VERIFIED' && (
          <div className="p-3.5 rounded-[12px] bg-[#1B1E2E] border border-amber-400/40 space-y-2.5">
            <p className="text-xs text-slate-100">
              Email <strong>{form.email.trim()}</strong> already has an active account on VIRTUAL TUNE.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/login?email=${encodeURIComponent(form.email.trim())}`}
                className="inline-flex items-center h-9 px-3.5 rounded-[10px] bg-[#0213B2] hover:bg-[#0115BC] text-xs font-bold text-white"
              >
                Sign In
              </Link>
              <Link
                to={`/forgot-password?email=${encodeURIComponent(form.email.trim())}`}
                className="inline-flex items-center h-9 px-3.5 rounded-[10px] bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-100 border border-white/15"
              >
                Forgot Password
              </Link>
            </div>
          </div>
        )}

        {duplicateState === 'UNVERIFIED' && (
          <div className="p-3.5 rounded-[12px] bg-amber-950/50 border border-amber-400/40 space-y-2.5">
            <p className="text-xs text-amber-100 leading-relaxed">
              Email <strong>{form.email.trim()}</strong> was registered earlier but is not verified yet (no duplicate garage will be created).
            </p>
            <button
              type="button"
              disabled={resendingUnverified}
              onClick={handleResendForExistingUnverified}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[10px] bg-[#0213B2] hover:bg-[#0115BC] text-xs font-bold text-white cursor-pointer disabled:opacity-60"
            >
              {resendingUnverified ? 'Resending...' : 'Resend Verification Link'}
            </button>
          </div>
        )}

        <div>
          <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-100 mb-1.5">
            Password <span className="text-red-500 dark:text-red-400">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              onBlur={() => void handleBlur('password')}
              placeholder="At least 8 characters"
              className={`${authInputClass(Boolean(fieldErrors.password))} pr-11`}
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
          <PasswordStrengthMeter password={form.password} />
        </div>

        <div className="pt-1">
          <label htmlFor="reg-terms" className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer leading-relaxed">
            <input
              id="reg-terms"
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => {
                setAgreedTerms(e.target.checked)
                if (e.target.checked && fieldErrors.terms) {
                  setFieldErrors((prev) => ({ ...prev, terms: null }))
                }
              }}
              className="w-4 h-4 mt-0.5 rounded accent-[#0213B2] shrink-0 cursor-pointer"
            />
            <span>
              I agree to the{' '}
              <button
                type="button"
                onClick={() => setPolicyModalOpen(true)}
                className="font-semibold text-[#0213B2] dark:text-[#93C5FD] underline cursor-pointer"
              >
                Terms of Use and Personal Data Protection Policy
              </button>{' '}
              under the Personal Data Protection Law 2025 (Law No. 91/2025/QH15) and Decree 356/2025/NĐ-CP.
            </span>
          </label>
          <AuthFieldError message={fieldErrors.terms} />
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-sm font-bold font-['Montserrat'] shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Creating Garage...</span>
              </>
            ) : (
              <span>Start 14-Day Free Trial</span>
            )}
          </button>
          <p className="text-center text-xs text-slate-600 dark:text-slate-300">
            No credit card required. Workshop address and branding can be configured after verification.
          </p>
        </div>
      </form>
    </AuthSplitLayout>
  )
}
