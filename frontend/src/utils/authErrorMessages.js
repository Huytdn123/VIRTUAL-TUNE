/**
 * Maps backend error codes to natural English UI messages so the frontend
 * remains 100% English regardless of backend message language.
 */
const ERROR_CODE_MESSAGES = {
  INVALID_CREDENTIALS: 'Incorrect email or password.',
  ACCOUNT_LOCKED: 'Account is locked. Please contact your garage owner.',
  EMAIL_NOT_VERIFIED: 'Email is not verified. Please check your inbox to verify your account.',
  EMAIL_ALREADY_VERIFIED: 'This email is already registered and verified. Please sign in or reset your password.',
  EMAIL_UNVERIFIED_EXISTS: 'This email is already registered but not yet verified. You can resend the verification link.',
  EMAIL_ALREADY_EXISTS: 'This email is already in use by another account.',
  INVITATION_PENDING: 'Account is pending activation. Please open the invitation link in your email to set your password.',
  SEAT_LIMIT_REACHED: 'Staff seat limit reached for your current plan. Please upgrade your plan or lock/archive an account.',
  SUBSCRIPTION_READ_ONLY: 'Garage is in read-only mode. Renew your subscription to unlock.',
  SUBSCRIPTION_EXPIRED: 'Garage is in read-only mode. Renew your subscription to unlock.',
  SUBSCRIPTION_LOCKED: 'Garage is locked (read-only mode). Please contact platform admin.',
  HANDOVER_REQUIRED: 'This staff member has open leads or work orders. Please select a handover recipient and confirm.',
  VERIFICATION_TOKEN_INVALID: 'Verification link is invalid or missing.',
  VERIFICATION_TOKEN_USED: 'This verification link has already been used.',
  VERIFICATION_TOKEN_EXPIRED: 'Verification link expired after 24 hours. Please request a new link.',
  RESET_TOKEN_INVALID: 'Password reset link is invalid, expired, or has already been used.',
  RESET_TOKEN_USED: 'Password reset link has already been used.',
  RESET_TOKEN_EXPIRED: 'Password reset link has expired. Please request a new one.',
  INVITATION_INVALID: 'Invitation link is invalid, cancelled, or has already been used.',
  INVITATION_CANCELLED: 'This invitation was cancelled or replaced by a newer link.',
  INVITATION_USED: 'This invitation has already been accepted. Please sign in.',
  INVITATION_EXPIRED: 'This invitation expired after 7 days. Please ask your garage owner to resend it.'
}

export function getEnglishApiError(err, fallback = 'An unexpected error occurred. Please try again.') {
  const data = err?.response?.data || {}
  const code = data.code || data.error
  if (code === 'ACCOUNT_TEMP_LOCKED') {
    const sec = data.retryAfterSeconds ? ` Try again in ${data.retryAfterSeconds}s.` : ''
    return `Too many failed login attempts. Account temporarily locked.${sec}`
  }
  if (code === 'RATE_LIMITED') {
    const sec = data.retryAfterSeconds ? ` Please wait ${data.retryAfterSeconds}s.` : ''
    return `Too many requests.${sec}`
  }
  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code]
  }
  return data.message || fallback
}

export function getEnglishCodeMessage(code, retryAfterSeconds = null, fallback = '') {
  if (code === 'ACCOUNT_TEMP_LOCKED') {
    const sec = retryAfterSeconds ? ` Try again in ${retryAfterSeconds}s.` : ''
    return `Too many failed login attempts. Account temporarily locked.${sec}`
  }
  if (code === 'RATE_LIMITED') {
    const sec = retryAfterSeconds ? ` Please wait ${retryAfterSeconds}s.` : ''
    return `Too many requests.${sec}`
  }
  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code]
  }
  return fallback
}
