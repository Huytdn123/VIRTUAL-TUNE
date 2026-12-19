import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { authApi } from '../services/api'
import { DEFAULT_BRAND_PRIMARY, applyBrandThemeToDocument } from '../theme/brandTheme'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('vt_auth_user')
      const savedToken = localStorage.getItem('vt_auth_token')
      if (savedUser && savedToken) {
        return JSON.parse(savedUser)
      }
      return null
    } catch {
      return null
    }
  })

  const [token, setToken] = useState(() => {
    return localStorage.getItem('vt_auth_token') || null
  })

  const [loginModalOpen, setLoginModalOpen] = useState(false)

  const openLoginModal = useCallback(() => setLoginModalOpen(true), [])
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), [])

  // Verify authentication session with backend on start
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('vt_auth_token')
      if (savedToken) {
        try {
          const me = await authApi.getMe()
          if (me) {
            setCurrentUser(me)
            localStorage.setItem('vt_auth_user', JSON.stringify(me))
          }
        } catch {
          // Token expired or invalid
          setCurrentUser(null)
          setToken(null)
          localStorage.removeItem('vt_auth_token')
          localStorage.removeItem('vt_auth_user')
        }
      }
    }
    void initAuth()
  }, [])

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('vt_auth_user', JSON.stringify(currentUser))
    } else {
      localStorage.removeItem('vt_auth_user')
    }
  }, [currentUser])

  // Real backend authentication
  const login = useCallback(async (username, password) => {
    try {
      const res = await authApi.login(username.trim(), password)
      if (res?.success && res?.token) {
        setToken(res.token)
        localStorage.setItem('vt_auth_token', res.token)

        // Fetch /api/auth/me to get the full authenticated UserDTO
        let user = res.user
        try {
          const me = await authApi.getMe()
          if (me) user = me
        } catch {
          // use user from login response
        }

        setCurrentUser(user)
        localStorage.setItem('vt_auth_user', JSON.stringify(user))
        closeLoginModal()
        return { success: true, user }
      }
      return { success: false, message: res?.message || 'Invalid username or password' }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Invalid username or password'
      return { success: false, message: errorMsg }
    }
  }, [closeLoginModal])

  // Logout handler
  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore network error on logout
    }
    setCurrentUser(null)
    setToken(null)
    localStorage.removeItem('vt_auth_token')
    localStorage.removeItem('vt_auth_user')
  }, [])

  const updateCurrentUser = useCallback((updatedUser) => {
    if (!updatedUser) return
    setCurrentUser(updatedUser)
    localStorage.setItem('vt_auth_user', JSON.stringify(updatedUser))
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
      localStorage.setItem('vt_auth_user', JSON.stringify(nextUser))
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
    logout,
    updateCurrentUser,
    updateGarageBranding,
    loginModalOpen,
    setLoginModalOpen,
    openLoginModal,
    closeLoginModal
  }), [
    currentUser,
    role,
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
    logout,
    updateCurrentUser,
    updateGarageBranding,
    loginModalOpen,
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
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
