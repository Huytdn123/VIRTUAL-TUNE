import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth, resolveRoleLandingPath } from '../contexts/AuthContext'

/**
 * ProtectedRoute - Role & Email Verification Guard (Flow 1)
 * 1. Unauthenticated user -> redirects to /login preserving destination in location.state.from.
 * 2. Authenticated but unverified email -> redirects to /verify-email.
 * 3. Insufficient role -> shows a clear Vietnamese Access Denied card.
 */
export default function ProtectedRoute({ children, allowedRoles = null, requireAuth = true }) {
  const location = useLocation()
  const { currentUser, role, isAuthenticated, emailVerified } = useAuth()

  if (requireAuth && !isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`
    return <Navigate to="/login" state={{ from: returnTo }} replace />
  }

  if (isAuthenticated && currentUser && currentUser.emailVerified === false && !emailVerified) {
    const emailParam = currentUser.email ? `?email=${encodeURIComponent(currentUser.email)}` : ''
    return <Navigate to={`/verify-email${emailParam}`} replace />
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const fallbackHome = resolveRoleLandingPath(currentUser)
    return (
      <div className="flex-1 flex items-center justify-center p-6 min-h-[calc(100vh-64px)] bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC]">
        <div className="w-full max-w-md rounded-2xl p-6 text-center bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-lg">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <span className="material-symbols-outlined text-2xl">block</span>
          </div>

          <h3 className="text-base font-bold font-['Montserrat'] mb-1.5">
            Access Denied
          </h3>

          <p className="text-xs text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
            Your current role does not have permission to view this page.
          </p>

          <Link
            to={fallbackHome}
            className="inline-flex items-center justify-center h-11 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-semibold font-['Montserrat'] transition-colors"
          >
            Go to Home Workspace
          </Link>
        </div>
      </div>
    )
  }

  return children
}
