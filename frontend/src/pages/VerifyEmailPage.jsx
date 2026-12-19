import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import AuthSplitLayout, {
  authInputClass,
  AuthFieldError,
  DevPreviewLinkBox
} from '../components/auth/AuthSplitLayout'
import { getEnglishApiError } from '../utils/authErrorMessages'

function readPendingVerifyState(queryEmail) {
  try {
    const raw = sessionStorage.getItem('vt_pending_verify')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!queryEmail || parsed.email === queryEmail) {
        return parsed
      }
    }
  } catch {
    // ignore storage parse issues
  }
  return { email: queryEmail || '', devVerificationLink: null, cooldownSeconds: 0 }
}

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { adoptAuthSession } = useAuth()

  const tokenParam = searchParams.get('token') || ''
  const queryEmail = searchParams.get('email') || ''
  const initialPending = readPendingVerifyState(queryEmail)

  const [email, setEmail] = useState(queryEmail || initialPending.email || '')
  const [devPreviewLink, setDevPreviewLink] = useState(initialPending.devVerificationLink || null)
  const [cooldown, setCooldown] = useState(tokenParam ? 0 : (initialPending.cooldownSeconds || 0))

  const [verifyingToken, setVerifyingToken] = useState(Boolean(tokenParam))
  const [tokenError, setTokenError] = useState(null)
  const [verifiedSuccess, setVerifiedSuccess] = useState(false)
  const consumedTokenRef = useRef(null)

  const [resending, setResending] = useState(false)
  const [statusMessage, setStatusMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  const [showChangeEmail, setShowChangeEmail] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingEmail, setChangingEmail] = useState(false)
  const [changeEmailError, setChangeEmailError] = useState(null)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  useEffect(() => {
    if (!tokenParam) {
      setVerifyingToken(false)
      return
    }
    if (consumedTokenRef.current === tokenParam) {
      return
    }
    consumedTokenRef.current = tokenParam

    const runVerification = async () => {
      setVerifyingToken(true)
      setTokenError(null)
      try {
        const res = await authApi.verifyEmail(tokenParam)
        if (res?.success && res?.token && res?.user) {
          sessionStorage.removeItem('vt_pending_verify')
          setVerifiedSuccess(true)
          adoptAuthSession(res.token, res.user, true)
          setTimeout(() => {
            void navigate('/dashboard?onboarding=1', { replace: true })
          }, 600)
        } else {
          setTokenError('Verification link is invalid or has expired.')
        }
      } catch (err) {
        const data = err.response?.data || {}
        if (data.email && !email) {
          setEmail(data.email)
        }
        setTokenError(
          getEnglishApiError(err, 'Verification link has expired or has already been used. Please resend.')
        )
      } finally {
        setVerifyingToken(false)
      }
    }

    void runVerification()
  }, [tokenParam, adoptAuthSession, navigate, email])

  const handleResend = async () => {
    if (resending || cooldown > 0) return
    if (!email.trim()) {
      setErrorMessage('Please enter your account email to resend the verification link.')
      return
    }

    setResending(true)
    setErrorMessage(null)
    setStatusMessage(null)
    try {
      const res = await authApi.resendVerification({
        email: email.trim(),
        frontendOrigin: window.location.origin
      })
      setTokenError(null)
      if (tokenParam) {
        setSearchParams({ email: email.trim() }, { replace: true })
      }
      setStatusMessage(`A new verification link has been sent to ${email.trim()} (valid for 24 hours).`)
      setDevPreviewLink(res.devVerificationLink || null)
      setCooldown(60)
      sessionStorage.setItem(
        'vt_pending_verify',
        JSON.stringify({
          email: email.trim(),
          devVerificationLink: res.devVerificationLink || null,
          cooldownSeconds: 60
        })
      )
    } catch (err) {
      const data = err.response?.data || {}
      if (data.retryAfterSeconds) {
        setCooldown(Number(data.retryAfterSeconds))
      }
      setErrorMessage(getEnglishApiError(err, 'Could not resend verification email. Please try again.'))
    } finally {
      setResending(false)
    }
  }

  const handleChangeEmailSubmit = async (e) => {
    e.preventDefault()
    if (changingEmail) return
    setChangeEmailError(null)

    if (!newEmail.trim() || !newEmail.includes('@')) {
      setChangeEmailError('Please enter a valid new email address.')
      return
    }
    if (!confirmPassword) {
      setChangeEmailError('Please enter your registered password to confirm.')
      return
    }

    setChangingEmail(true)
    try {
      const res = await authApi.changeUnverifiedEmail({
        oldEmail: email.trim(),
        newEmail: newEmail.trim(),
        password: confirmPassword,
        frontendOrigin: window.location.origin
      })
      const updatedEmail = res.email || newEmail.trim()
      setEmail(updatedEmail)
      setDevPreviewLink(res.devVerificationLink || null)
      setStatusMessage(`Updated email to ${updatedEmail} and sent a new verification link.`)
      setCooldown(60)
      setShowChangeEmail(false)
      setNewEmail('')
      setConfirmPassword('')
      setSearchParams({ email: updatedEmail }, { replace: true })
      sessionStorage.setItem(
        'vt_pending_verify',
        JSON.stringify({
          email: updatedEmail,
          devVerificationLink: res.devVerificationLink || null,
          cooldownSeconds: 60
        })
      )
    } catch (err) {
      setChangeEmailError(getEnglishApiError(err, 'Could not update email address.'))
    } finally {
      setChangingEmail(false)
    }
  }

  return (
    <AuthSplitLayout
      badgeText="Activate 14-Day Trial"
      title={tokenParam ? 'Verifying Your Email' : 'Check Your Inbox'}
      subtitle={
        tokenParam
          ? 'Validating your verification link and starting your 14-day Pro trial.'
          : 'One last step: verify your email address to activate your Garage Owner account and start your 14-day Pro trial.'
      }
      footerSlot={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/login" className="font-semibold text-[#93C5FD] hover:text-white underline">
            Back to Sign In
          </Link>
          <Link to="/register" className="text-slate-300 hover:text-white underline">
            Register another garage
          </Link>
        </div>
      }
    >
      {verifyingToken && (
        <div className="py-8 text-center space-y-3">
          <div className="w-10 h-10 mx-auto border-3 border-[#60A5FA] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-200 font-medium">
            Verifying your link and starting your 14-day trial...
          </p>
        </div>
      )}

      {!verifyingToken && verifiedSuccess && (
        <div className="p-4 rounded-[12px] bg-emerald-950/60 border border-emerald-400/40 text-emerald-100 text-sm space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <span className="material-symbols-outlined text-lg">verified</span>
            <span>Email Verified Successfully!</span>
          </div>
          <p className="text-xs text-emerald-200">
            Your 14-day free Pro trial is now active. Redirecting to your workshop dashboard...
          </p>
        </div>
      )}

      {!verifyingToken && !verifiedSuccess && (
        <div className="space-y-4">
          {tokenError && (
            <div className="p-4 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <span className="material-symbols-outlined text-base shrink-0">error</span>
                <span>{tokenError}</span>
              </div>
              {!email && (
                <div className="pt-2">
                  <label htmlFor="verify-fallback-email" className="block text-xs font-semibold text-slate-100 mb-1.5">
                    Enter your registered email to resend a new link
                  </label>
                  <input
                    id="verify-fallback-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@workshop.vn"
                    className={authInputClass(false)}
                  />
                </div>
              )}
            </div>
          )}

          {!tokenError && (
            <div className="p-4 rounded-[12px] bg-[#1B1E2E] border border-white/15 space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span className="material-symbols-outlined text-base text-[#93C5FD]">mark_email_unread</span>
                <span>A single-use verification link (valid for 24 hours) was sent to:</span>
              </div>
              {email ? (
                <div className="text-sm font-bold text-white break-all">{email}</div>
              ) : (
                <div>
                  <label htmlFor="verify-manual-email" className="block text-xs font-semibold text-slate-100 mb-1.5">
                    Registered Email Address
                  </label>
                  <input
                    id="verify-manual-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@workshop.vn"
                    className={authInputClass(false)}
                  />
                </div>
              )}
              <p className="text-xs text-slate-300 leading-relaxed pt-1">
                Tip: If you don&apos;t see it within 1–2 minutes, please check your <strong className="text-white">Spam / Junk</strong> folder.
              </p>
            </div>
          )}

          {statusMessage && (
            <div className="p-3.5 rounded-[12px] bg-emerald-950/60 border border-emerald-400/40 text-emerald-200 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">check_circle</span>
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-[12px] bg-red-950/60 border border-red-400/40 text-red-200 text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <DevPreviewLinkBox
            link={devPreviewLink}
            label="Verify Now via Preview Link (Dev)"
          />

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={handleResend}
              className="flex-1 h-12 px-4 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs sm:text-sm font-bold font-['Montserrat'] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {resending ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Resending...</span>
                </>
              ) : cooldown > 0 ? (
                <span>Resend in ({cooldown}s)</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">forward_to_inbox</span>
                  <span>Resend Verification Link</span>
                </>
              )}
            </button>

            {email && (
              <button
                type="button"
                onClick={() => {
                  setShowChangeEmail((prev) => !prev)
                  setChangeEmailError(null)
                }}
                className="h-12 px-4 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {showChangeEmail ? 'Cancel' : 'Change Email'}
              </button>
            )}
          </div>

          {showChangeEmail && (
            <form
              onSubmit={handleChangeEmailSubmit}
              noValidate
              className="p-4 rounded-[12px] bg-[#1B1E2E] border border-white/15 space-y-3"
            >
              <h3 className="text-xs font-bold text-white">
                Update Verification Email Address
              </h3>
              <div>
                <label htmlFor="change-new-email" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  New Email <span className="text-red-400">*</span>
                </label>
                <input
                  id="change-new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="new-email@workshop.vn"
                  className={authInputClass(Boolean(changeEmailError))}
                />
              </div>
              <div>
                <label htmlFor="change-verify-pwd" className="block text-xs font-semibold text-slate-100 mb-1.5">
                  Confirm Password <span className="text-red-400">*</span>
                </label>
                <input
                  id="change-verify-pwd"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter your registered password"
                  className={authInputClass(Boolean(changeEmailError))}
                />
                <AuthFieldError message={changeEmailError} />
              </div>
              <button
                type="submit"
                disabled={changingEmail}
                className="w-full h-11 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold cursor-pointer disabled:opacity-55"
              >
                {changingEmail ? 'Updating...' : 'Save New Email & Resend Link'}
              </button>
            </form>
          )}
        </div>
      )}
    </AuthSplitLayout>
  )
}
