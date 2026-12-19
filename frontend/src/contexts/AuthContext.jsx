import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { authApi } from '../services/api'
import { DEFAULT_BRAND_PRIMARY, applyBrandThemeToDocument } from '../theme/brandTheme'

const AuthContext = createContext(null)

function getStoredToken() {
  return localStorage.getItem('vt_auth_token') || sessionStorage.getItem('vt_auth_token') || null
}

function getStoredUser() {
  try {
    const savedToken = getStoredToken()
    const savedUser = localStorage.getItem('vt_auth_user') || sessionStorage.getItem('vt_auth_user')
    if (savedUser && savedToken) {
      return JSON.parse(savedUser)
    }
    return null
  } catch {
    return null
  }
}

export function resolveRoleLandingPath(user) {
  if (!user) return '/login'
  const role = (user.role || '').toUpperCase()
  const workGroup = (user.workGroup || '').toUpperCase()

  if (role === 'ADMIN') {
    return '/admin'
  }
  if (role === 'GARAGE_OWNER' || role === 'LEAD_TECHNICIAN') {
    return '/dashboard'
  }
  if (role === 'STAFF') {
    if (workGroup === 'TECHNICIAN') {
      return '/quotation?tab=workorders&mine=1'
    }
    return '/configurator'
  }
  return '/'
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(getStoredUser)
  const [token, setToken] = useState(getStoredToken)
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [sessionExpiredReason, setSessionExpiredReason] = useState(null)

  const clearStoredAuth = useCallback(() => {
    setCurrentUser(null)
    setToken(null)
    localStorage.removeItem('vt_auth_token')
    localStorage.removeItem('vt_auth_user')
    sessionStorage.removeItem('vt_auth_token')
    sessionStorage.removeItem('vt_auth_user')
  }, [])

  const openLoginModal = useCallback((reason = null) => {
    if (typeof reason === 'string') {
      setSessionExpiredReason(reason)
    }
    setLoginModalOpen(true)
  }, [])

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false)
    setSessionExpiredReason(null)
  }, [])

  // Verify authentication session with backend on app start
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = getStoredToken()
      if (savedToken) {
        try {
          const me = await authApi.getMe()
          if (me) {
            setCurrentUser(me)
            const storage = localStorage.getItem('vt_auth_token') ? localStorage : sessionStorage
            storage.setItem('vt_auth_user', JSON.stringify(me))
          }
        } catch {
          clearStoredAuth()
        }
      }
    }
    void initAuth()
  }, [clearStoredAuth])

  // Open LoginModal ONLY when an active session expires or is revoked mid-use
  useEffect(() => {
    const handleSessionExpired = (e) => {
      const msg = e.detail?.message || 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.'
      clearStoredAuth()
      setSessionExpiredReason(msg)
      setLoginModalOpen(true)
    }
    window.addEventListener('vt:session-expired', handleSessionExpired)
    return () => window.removeEventListener('vt:session-expired', handleSessionExpired)
  }, [clearStoredAuth])

  const adoptAuthSession = useCallback((jwtToken, userObj, rememberMe = true) => {
    if (!jwtToken || !userObj) return
    const targetStorage = rememberMe ? localStorage : sessionStorage
    const otherStorage = rememberMe ? sessionStorage : localStorage
    otherStorage.removeItem('vt_auth_token')
    otherStorage.removeItem('vt_auth_user')

    setToken(jwtToken)
    setCurrentUser(userObj)
    targetStorage.setItem('vt_auth_token', jwtToken)
    targetStorage.setItem('vt_auth_user', JSON.stringify(userObj))
    closeLoginModal()
  }, [closeLoginModal])

  const login = useCallback(async (username, password, rememberMe = true) => {
    try {
      const res = await authApi.login(username.trim(), password)
      if (res?.success && res?.token) {
        if (rememberMe) {
          localStorage.setItem('vt_remember_username', username.trim())
        } else {
          localStorage.removeItem('vt_remember_username')
        }

        const targetStorage = rememberMe ? localStorage : sessionStorage
        const otherStorage = rememberMe ? sessionStorage : localStorage
        otherStorage.removeItem('vt_auth_token')
        otherStorage.removeItem('vt_auth_user')
        targetStorage.setItem('vt_auth_token', res.token)
        setToken(res.token)

        let user = res.user
        try {
          const me = await authApi.getMe()
          if (me) user = me
        } catch {
          // fallback to login response user
        }

        setCurrentUser(user)
        targetStorage.setItem('vt_auth_user', JSON.stringify(user))
        closeLoginModal()
        return { success: true, user }
      }
      return {
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: res?.message || 'Email hoặc mật khẩu không đúng'
      }
    } catch (err) {
      const data = err.response?.data || {}
      return {
        success: false,
        code: data.code || data.error || 'LOGIN_FAILED',
        message: data.message || 'Email hoặc mật khẩu không đúng',
        retryAfterSeconds: data.retryAfterSeconds ?? null,
        failedAttempts: data.failedAttempts ?? null,
        email: data.email ?? null
      }
    }
  }, [closeLoginModal])

  // Decision 1D: Garage registration does NOT auto-login; redirects to /verify-email
  const registerGarage = useCallback(async (payload) => {
    try {
      const res = await authApi.registerGarage(payload)
      if (res?.success) {
        return {
          success: true,
          requiresVerification: Boolean(res.requiresVerification),
          email: res.email,
          garageName: res.garageName,
          expiresInHours: res.expiresInHours,
          devVerificationLink: res.devVerificationLink || null,
          message: res.message
        }
      }
      return { success: false, message: res?.message || 'Đăng ký xưởng không thành công.' }
    } catch (err) {
      const data = err.response?.data || {}
      return {
        success: false,
        code: data.code || data.error || 'REGISTER_FAILED',
        email: data.email || payload?.email || null,
        message: data.message || 'Không thể hoàn tất đăng ký. Vui lòng kiểm tra kết nối và thử lại.'
      }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore network error on logout
    }
    clearStoredAuth()
  }, [clearStoredAuth])

  const updateCurrentUser = useCallback((updatedUser) => {
    if (!updatedUser) return
    setCurrentUser((prev) => {
      const merged = { ...(prev || {}), ...updatedUser }
      const storage = localStorage.getItem('vt_auth_token') ? localStorage : sessionStorage
      storage.setItem('vt_auth_user', JSON.stringify(merged))
      return merged
    })
  }, [])

  const refreshMe = useCallback(async () => {
    const savedToken = getStoredToken()
    if (!savedToken) return null
    try {
      const me = await authApi.getMe()
      if (me) {
        setCurrentUser(me)
        const storage = localStorage.getItem('vt_auth_token') ? localStorage : sessionStorage
        storage.setItem('vt_auth_user', JSON.stringify(me))
      }
      return me
    } catch {
      return null
    }
  }, [])

  const updateGarageBranding = useCallback((profileData) => {
    if (!profileData) return
    setCurrentUser((prev) => {
      if (!prev) return prev
      const nextGarage = {
        ...(prev.garage || {}),
        garageId: profileData.garageId ?? prev.garage?.garageId,
        garageCode: profileData.garageCode ?? prev.garage?.garageCode,
        garageName: profileData.garageName ?? prev.garage?.garageName,
        displayName: profileData.displayName ?? profileData.garageName ?? prev.garage?.displayName,
        logoUrl: profileData.logoUrl ?? prev.garage?.logoUrl,
        primaryColor: profileData.primaryColor ?? prev.garage?.primaryColor,
        hidePlatformBrand: Boolean(profileData.hidePlatformBrand),
        whiteLabelColorAllowed: profileData.subscription?.whiteLabelColor ?? prev.garage?.whiteLabelColorAllowed,
        whiteLabelLogoAllowed: profileData.subscription?.whiteLabelLogo ?? prev.garage?.whiteLabelLogoAllowed,
        hidePlatformBrandAllowed: profileData.subscription?.hidePlatformBrand ?? prev.garage?.hidePlatformBrandAllowed,
        address: profileData.address ?? prev.garage?.address,
        city: profileData.city ?? prev.garage?.city,
        phone: profileData.phone ?? prev.garage?.phone,
        email: profileData.email ?? prev.garage?.email,
        website: profileData.website ?? prev.garage?.website,
        workingHours: profileData.workingHours ?? prev.garage?.workingHours,
        description: profileData.description ?? prev.garage?.description,
        services: Array.isArray(profileData.services) ? profileData.services : (prev.garage?.services || []),
      }
      const nextUser = {
        ...prev,
        garageName: nextGarage.garageName || prev.garageName,
        garage: nextGarage,
        subscription: profileData.subscription || prev.subscription,
      }
      const storage = localStorage.getItem('vt_auth_token') ? localStorage : sessionStorage
      storage.setItem('vt_auth_user', JSON.stringify(nextUser))
      return nextUser
    })
  }, [])

  const garage = currentUser?.garage || null
  const subscription = currentUser?.subscription || null

  useEffect(() => {
    const colorAllowed = Boolean(
      garage?.whiteLabelColorAllowed ?? subscription?.whiteLabelColor
    )
    const activeBrandHex = colorAllowed && garage?.primaryColor
      ? garage.primaryColor
      : DEFAULT_BRAND_PRIMARY
    applyBrandThemeToDocument(activeBrandHex)
  }, [garage?.whiteLabelColorAllowed, garage?.primaryColor, subscription?.whiteLabelColor])
  const role = currentUser?.role || 'GUEST'
  const status = currentUser?.status || null
  const workGroup = currentUser?.workGroup || null
  const emailVerified = Boolean(currentUser?.emailVerified)
  const isAuthenticated = Boolean(currentUser && token)
  const isTrial = subscription?.effectiveStatus === 'TRIAL'
  const trialDaysRemaining = subscription?.daysRemaining ?? 0
  const isReadOnly = role !== 'ADMIN' && Boolean(subscription?.readOnly)
  const planCode = subscription?.planCode || null

  const hasFeature = useCallback((featureKey) => {
    if (role === 'ADMIN') return true
    if (!subscription || subscription.readOnly) return false
    switch (featureKey) {
      case 'whiteLabelLogo':
        return Boolean(subscription.whiteLabelLogo)
      case 'whiteLabelColor':
        return Boolean(subscription.whiteLabelColor)
      case 'hidePlatformBrand':
        return Boolean(subscription.hidePlatformBrand)
      case 'exportImage':
        return Boolean(subscription.exportImage)
      case 'exportVideo360':
        return Boolean(subscription.exportVideo360)
      case 'crmFull':
        return subscription.crmLevel === 'FULL'
      default:
        return false
    }
  }, [role, subscription])

  const contextValue = useMemo(() => ({
    currentUser,
    role,
    status,
    workGroup,
    emailVerified,
    isAuthenticated,
    token,
    garage,
    subscription,
    planCode,
    isTrial,
    trialDaysRemaining,
    isReadOnly,
    hasFeature,
    login,
    registerGarage,
    adoptAuthSession,
    logout,
    updateCurrentUser,
    updateGarageBranding,
    refreshMe,
    resolveRoleLandingPath,
    loginModalOpen,
    sessionExpiredReason,
    setLoginModalOpen,
    openLoginModal,
    closeLoginModal
  }), [
    currentUser,
    role,
    status,
    workGroup,
    emailVerified,
    isAuthenticated,
    token,
    garage,
    subscription,
    planCode,
    isTrial,
    trialDaysRemaining,
    isReadOnly,
    hasFeature,
    login,
    registerGarage,
    adoptAuthSession,
    logout,
    updateCurrentUser,
    updateGarageBranding,
    refreshMe,
    loginModalOpen,
    sessionExpiredReason,
    openLoginModal,
    closeLoginModal
  ])

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
