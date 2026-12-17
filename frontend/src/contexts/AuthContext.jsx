import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { authApi } from '../services/api'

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

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(getStoredUser)
  const [token, setToken] = useState(getStoredToken)

  const [loginModalOpen, setLoginModalOpen] = useState(false)

  const openLoginModal = useCallback(() => setLoginModalOpen(true), [])
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), [])

  // Verify authentication session with backend on start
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
          // Token expired or invalid
          setCurrentUser(null)
          setToken(null)
          localStorage.removeItem('vt_auth_token')
          localStorage.removeItem('vt_auth_user')
          sessionStorage.removeItem('vt_auth_token')
          sessionStorage.removeItem('vt_auth_user')
        }
      }
    }
    void initAuth()
  }, [])

  useEffect(() => {
    if (currentUser) {
      const storage = localStorage.getItem('vt_auth_token') ? localStorage : sessionStorage
      storage.setItem('vt_auth_user', JSON.stringify(currentUser))
    } else {
      localStorage.removeItem('vt_auth_user')
      sessionStorage.removeItem('vt_auth_user')
    }
  }, [currentUser])

  // Real backend authentication
  const login = useCallback(async (username, password, rememberMe = true) => {
    try {
      const res = await authApi.login(username.trim(), password)
      if (res?.success && res?.token) {
        const targetStorage = rememberMe ? localStorage : sessionStorage
        const otherStorage = rememberMe ? sessionStorage : localStorage
        otherStorage.removeItem('vt_auth_token')
        otherStorage.removeItem('vt_auth_user')

        setToken(res.token)
        targetStorage.setItem('vt_auth_token', res.token)

        if (rememberMe) {
          localStorage.setItem('vt_remember_username', username.trim())
        } else {
          localStorage.removeItem('vt_remember_username')
        }

        // Fetch /api/auth/me to get the full authenticated UserDTO
        let user = res.user
        try {
          const me = await authApi.getMe()
          if (me) user = me
        } catch {
          // use user from login response
        }

        setCurrentUser(user)
        targetStorage.setItem('vt_auth_user', JSON.stringify(user))
        closeLoginModal()
        return { success: true, user }
      }
      return { success: false, message: res?.message || 'Invalid username/email or password.' }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Invalid username/email or password.'
      return { success: false, message: errorMsg }
    }
  }, [closeLoginModal])

  // Garage B2B registration + immediate 14-day Pro Trial login
  const registerGarage = useCallback(async (payload) => {
    try {
      const res = await authApi.registerGarage(payload)
      if (res?.success && res?.token) {
        setToken(res.token)
        localStorage.setItem('vt_auth_token', res.token)
        setCurrentUser(res.user)
        localStorage.setItem('vt_auth_user', JSON.stringify(res.user))
        closeLoginModal()
        return { success: true, user: res.user, message: res.message }
      }
      return { success: false, message: res?.message || 'Garage registration failed.' }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Garage registration failed. Please check your details.'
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
    sessionStorage.removeItem('vt_auth_token')
    sessionStorage.removeItem('vt_auth_user')
  }, [])

  const updateCurrentUser = useCallback((updatedUser) => {
    if (!updatedUser) return
    setCurrentUser(updatedUser)
    localStorage.setItem('vt_auth_user', JSON.stringify(updatedUser))
  }, [])

  const garage = currentUser?.garage || null
  const subscription = currentUser?.subscription || null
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
    registerGarage,
    logout,
    updateCurrentUser,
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
    registerGarage,
    logout,
    updateCurrentUser,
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
