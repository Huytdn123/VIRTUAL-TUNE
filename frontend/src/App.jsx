import React, { useEffect, useState, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation, Navigate, Link } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import UnifiedNavbar from './components/UnifiedNavbar'
import LoginModal from './components/LoginModal'
import ProtectedRoute from './components/ProtectedRoute'
import PageLoadingFallback from './components/PageLoadingFallback'

import HomePage from './pages/HomePage'
import CarsCatalogPage from './pages/CarsCatalogPage'
import ConfiguratorPage from './pages/ConfiguratorPage'
import FitmentMatrixPage from './pages/FitmentMatrixPage'
import GarageDashboardPage from './pages/GarageDashboardPage'
import QuotationInvoicePage from './pages/QuotationInvoicePage'
import ModificationWarrantyPage from './pages/ModificationWarrantyPage'
import GarageProfilePage from './pages/GarageProfilePage'
import KnowledgeHubPage from './pages/KnowledgeHubPage'
import PartsCartCheckoutPage from './pages/PartsCartCheckoutPage'
import PartsStorePage from './pages/PartsStorePage'
import AccountPage from './pages/AccountPage'
import LoginPage from './pages/LoginPage'
import RegisterGaragePage from './pages/RegisterGaragePage'
import VerifyEmailPage from './pages/VerifyEmailPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AcceptInvitePage from './pages/AcceptInvitePage'
import AdminOverviewPage from './pages/AdminOverviewPage'
import AdminPage from './pages/AdminPage'

const GLOBAL_ROUTE_RULES = [
  { path: '/configurator', keywords: ['try configurator', 'cad configurator', 'launch 3d', 'start customizing', '3d config', 'cad staging', '3d studio'] },
  { path: '/sales', keywords: ['request demo', 'showroom', 'consultation', 'schedule live demo', 'sales mode', 'client consultation'] },
  { path: '/fitment', keywords: ['fitment engine', 'fitment matrix', 'fitment check', 'b2b fitment', 'compliance', 'compatibility', 'caliper clearance', 'tüv road legal'] },
  { path: '/shop', keywords: ['cửa hàng', 'store', 'phụ tùng', 'mua sắm', 'b2b store', 'bay dispatch', 'work order', 'dispatch', 'shop floor bay'] },
  { path: '/inventory', keywords: ['inventory', 'procurement', 'parts stock', 'b2b replenishment', 'reorder', 'order parts', 'sku catalog'] },
  { path: '/quotation', keywords: ['generate quote', 'proceed to quote', 'quotations', 'invoice', 'pricing', 'quotes & margin', 'calculate roi'] },
  { path: '/warranty', keywords: ['warranty', 'modification record', 'qr certificate', 'build passport'] },
  { path: '/dashboard', keywords: ['garage workspace', 'garage dashboard', 'operations dashboard', 'dashboard', 'revenue report'] },
  { path: '/profile', keywords: ['garage profile', 'marketplace', 'partner network', 'switch workshop', 'workshop profile'] },
  { path: '/knowledge', keywords: ['docs', 'knowledge', 'technical support', 'installation guide', 'platform settings'] },
]

const GLOBAL_TOAST_RULES = [
  { message: 'Vehicle build specification saved to Virtual Tune Cloud!', keywords: ['save config', 'save spec', 'bookmark'] },
  { message: 'Preparing 3D CAD (.STEP) and technical engineering package...', keywords: ['export', 'download cad', 'export step'] },
  { message: 'Generating official B2B commercial invoice printable format...', keywords: ['print quote', 'print invoice'] },
  { message: 'Viewport camera reset to standard 3/4 front angle!', keywords: ['reset view', 'reset camera'] },
]

function isGlobalInterceptIgnored(target, pathname, clickable) {
  if (!(target instanceof Element)) return true
  if (
    target.closest('form') ||
    target.closest('header') ||
    target.closest('input, textarea, select') ||
    pathname === '/login' ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/verify-email') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/accept-invite') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/configurator') ||
    pathname.startsWith('/cars') ||
    pathname.startsWith('/quotation') ||
    pathname.startsWith('/inventory') ||
    pathname.startsWith('/account')
  ) {
    return true
  }
  if (!clickable) return true
  return (
    clickable.type === 'submit' ||
    Boolean(clickable.closest('form')) ||
    Boolean(clickable.closest('header')) ||
    'noGlobalIntercept' in clickable.dataset
  )
}

function InteractiveAppWrapper() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isReadOnly, role } = useAuth()
  const [toast, setToast] = useState(null)

  // Scroll to top when changing route
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  useEffect(() => {
    const handleSubReadOnly = (e) => {
      const msg = e.detail?.message || 'Garage is in read-only mode. Renew your subscription to unlock.'
      setToast({ message: msg, type: 'error' })
      setTimeout(() => setToast(null), 4500)
    }
    window.addEventListener('vt:subscription-readonly', handleSubReadOnly)
    return () => window.removeEventListener('vt:subscription-readonly', handleSubReadOnly)
  }, [])

  useEffect(() => {
    const showToast = (message, type = 'success') => {
      setToast({ message, type })
      setTimeout(() => setToast(null), 3500)
    }

    const handleGlobalClick = (e) => {
      const target = e.target
      const clickable = target instanceof Element ? target.closest('a, button, [role="button"]') : null
      if (isGlobalInterceptIgnored(target, location.pathname, clickable)) return

      const rawText = (clickable.innerText || clickable.textContent || '').trim().toLowerCase()
      const href = clickable.getAttribute('href')

      const routeMatch = GLOBAL_ROUTE_RULES.find(rule => rule.keywords.some(kw => rawText.includes(kw)))
      if (routeMatch) {
        e.preventDefault()
        void navigate(routeMatch.path)
        return
      }

      const toastMatch = GLOBAL_TOAST_RULES.find(rule => rule.keywords.some(kw => rawText.includes(kw)))
      if (toastMatch) {
        e.preventDefault()
        showToast(toastMatch.message)
        return
      }

      if (href === '#' || href === '') {
        e.preventDefault()
      }
    }

    document.addEventListener('click', handleGlobalClick)
    return () => document.removeEventListener('click', handleGlobalClick)
  }, [location.pathname, navigate])

  return (
    <div className="min-h-screen bg-[#F3F5FA] text-[#111827] flex flex-col font-['Inter',sans-serif]">
      {/* STRICTLY SINGLE UNIFIED NAVBAR */}
      <UnifiedNavbar />

      {/* Brand Compliant Login & Role Selection Modal */}
      <LoginModal />

      {/* Read-only banner when garage subscription is EXPIRED or LOCKED */}
      {isReadOnly && (
        <div className="bg-amber-600 text-white text-xs font-['Montserrat'] font-semibold px-4 py-2.5 text-center flex flex-wrap items-center justify-center gap-3 z-40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-base">warning</span>
            <span>Garage is in read-only mode. Renew your subscription to unlock.</span>
          </div>
          {role === 'GARAGE_OWNER' && (
            <Link
              to="/account?tab=plan"
              className="px-2.5 py-1 rounded-lg bg-white text-amber-900 font-bold hover:bg-amber-50 transition-colors"
            >
              Renew Plan
            </Link>
          )}
        </div>
      )}

      {/* Professional Status Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 border border-white/20 text-white text-xs font-['Montserrat'] font-bold rounded-xl shadow-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4 duration-200 ${toast.type === 'error' ? 'bg-red-600' : 'bg-[#0213B2]'}`}>
          <span className="material-symbols-outlined text-base text-white">{toast.type === 'error' ? 'error' : 'check_circle'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Dynamic Viewport Container */}
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            {/* Authentication, Email Verification & Staff Invitation */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterGaragePage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/accept-invite" element={<AcceptInvitePage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminOverviewPage />
                </ProtectedRoute>
              }
            />

          {/* Main Precision Modules with RBAC */}
          <Route path="/" element={<HomePage />} />
          <Route path="/cars" element={<CarsCatalogPage />} />
          <Route path="/configurator" element={<ConfiguratorPage />} />
          <Route path="/sales" element={<Navigate to="/configurator" replace />} />
          <Route path="/shop" element={<PartsStorePage />} />
          <Route path="/warranty" element={<ModificationWarrantyPage />} />
          <Route path="/knowledge" element={<KnowledgeHubPage />} />

            {/* Protected Modules (Require Authentication & Specific Roles) */}
            <Route 
              path="/cart" 
              element={
                <ProtectedRoute requireAuth={true}>
                  <PartsCartCheckoutPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/inventory" 
              element={
                <ProtectedRoute allowedRoles={['GARAGE_OWNER', 'LEAD_TECHNICIAN', 'STAFF', 'ADMIN']}>
                  <PartsStorePage defaultTab="inventory" />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/fitment" 
              element={
                <ProtectedRoute allowedRoles={['GARAGE_OWNER', 'LEAD_TECHNICIAN', 'ADMIN']}>
                  <FitmentMatrixPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/quotation" 
              element={
                <ProtectedRoute requireAuth={true}>
                  <QuotationInvoicePage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute allowedRoles={['GARAGE_OWNER', 'LEAD_TECHNICIAN']}>
                  <GarageDashboardPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute requireAuth={true}>
                  <GarageProfilePage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/account" 
              element={
                <ProtectedRoute requireAuth={true}>
                  <AccountPage />
                </ProtectedRoute>
              } 
            />
            <Route
              path="/admin/platform"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />

            {/* Legacy & Shortcut Aliases */}
            <Route path="/my-builds" element={<Navigate to="/account?tab=builds" replace />} />
            <Route path="/compatibility" element={<Navigate to="/fitment" replace />} />
            <Route path="/data-mapping" element={<Navigate to="/fitment" replace />} />
            <Route path="/marketplace" element={<Navigate to="/profile" replace />} />

            {/* Catch-all redirect to Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <InteractiveAppWrapper />
        </AuthProvider>
      </Router>
    </ThemeProvider>
  )
}
