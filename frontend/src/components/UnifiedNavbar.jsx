import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { resolveGarageAssetUrl } from '../services/api'
import ThemeToggle from './ThemeToggle'

const logoImg = '/images/logo.jpg'

export const NAVIGATION_GROUPS = [
  {
    groupId: 'studio',
    label: '3D & Studio',
    icon: 'view_in_ar',
    items: [
      {
        path: '/cars',
        label: 'Vehicle Catalog',
        desc: 'Browse all 3D vehicles by make, body style & tuning support',
        icon: 'directions_car',
        badge: 'Garage',
      },
      {
        path: '/configurator',
        label: '3D CAD Studio',
        desc: 'Real-time 3D vehicle customization, stance & studio staging',
        icon: 'view_in_ar',
        badge: 'Core 3D',
      },
    ],
  },
  {
    groupId: 'engineering',
    label: 'Engineering',
    icon: 'precision_manufacturing',
    items: [
      {
        path: '/fitment',
        label: 'Fitment Check',
        desc: 'Axle clearances, PCD bolt patterns & TÜV tolerance matrix',
        icon: 'fact_check',
        badge: 'Matrix',
      },
      {
        path: '/shop',
        label: 'Performance Store',
        desc: 'Curated performance parts catalog and tuning components',
        icon: 'storefront',
        badge: 'Store',
      },
      {
        path: '/inventory',
        label: 'Warehouse Inventory',
        desc: 'Live SKU depot stock levels, ERP valuation & OEM procurement',
        icon: 'inventory_2',
        badge: 'Depot',
      },
    ],
  },
  {
    groupId: 'operations',
    label: 'Workshop Ops',
    icon: 'dashboard',
    items: [
      {
        path: '/quotation',
        label: 'Quotes & Margin',
        desc: 'Automated quotation, BOM, markup & commercial invoicing',
        icon: 'request_quote',
        badge: 'Billing',
      },
      {
        path: '/warranty',
        label: 'Modification & Warranty',
        desc: 'Vehicle build passport, modification records & digital warranty QR',
        icon: 'verified_user',
        badge: 'Warranty',
      },
      {
        path: '/profile',
        label: 'Workshop Profile',
        desc: 'Certified garage credentials, facility & B2B marketplace',
        icon: 'domain',
        badge: 'Network',
      },
    ],
  },
]

const ROLE_ALLOWED_PATHS = {
  GUEST: ['/cars', '/configurator', '/warranty', '/shop'],
  STAFF: ['/cars', '/configurator', '/shop', '/inventory', '/quotation', '/warranty'],
  LEAD_TECHNICIAN: ['/cars', '/configurator', '/fitment', '/shop', '/inventory', '/quotation', '/warranty', '/dashboard'],
}

function getFilteredNavGroups(currentUser, role) {
  let allowed = null
  if (!currentUser || role === 'GUEST') {
    allowed = ROLE_ALLOWED_PATHS.GUEST
  } else if (ROLE_ALLOWED_PATHS[role]) {
    allowed = ROLE_ALLOWED_PATHS[role]
  }
  return NAVIGATION_GROUPS
    .map((group) => ({
      ...group,
      items: allowed ? group.items.filter(it => allowed.includes(it.path)) : group.items,
    }))
    .filter((group) => group.items.length > 0)
}

function getNavThemeTokens(isDark) {
  if (isDark) {
    return {
      panelBg: '#14151D',
      panelBorder: '1px solid #282A3A',
      panelShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
      headerCardBg: '#1B1D28',
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      accentText: 'var(--vt-brand-text-dark)',
      activeBg: 'var(--vt-brand-tint)',
      activeBorder: '1px solid var(--vt-brand-border)',
      hoverBg: '#1E202C',
      badgeBg: 'var(--vt-brand-tint)',
      badgeBorder: '1px solid var(--vt-brand-border)',
      dividerColor: '#282A3A',
      mobileLinkMuted: '#475569',
    }
  }
  return {
    panelBg: '#E5E8F0',
    panelBorder: '1px solid #E2E8F0',
    panelShadow: '0 12px 32px rgba(15, 23, 42, 0.12)',
    headerCardBg: '#F8FAFC',
    textPrimary: '#111827',
    textSecondary: '#475569',
    textMuted: '#64748B',
    accentText: 'var(--vt-brand-text-light)',
    activeBg: 'var(--vt-brand-tint)',
    activeBorder: '1px solid var(--vt-brand-border)',
    hoverBg: '#F1F5F9',
    badgeBg: 'var(--vt-brand-tint)',
    badgeBorder: '1px solid var(--vt-brand-border)',
    dividerColor: '#E2E8F0',
    mobileLinkMuted: '#475569',
  }
}

function getRoleBadgeTextColor(role, tokens) {
  if (role === 'ADMIN') return '#EF4444'
  if (role === 'GARAGE_OWNER') return tokens.accentText
  if (role === 'LEAD_TECHNICIAN' || role === 'STAFF') return '#16A34A'
  return '#D97706'
}

function getNavItemVisuals(isCurrent, tokens) {
  return {
    backgroundColor: isCurrent ? tokens.activeBg : 'transparent',
    border: isCurrent ? tokens.activeBorder : '1px solid transparent',
    color: isCurrent ? tokens.accentText : tokens.textPrimary,
    iconBoxBg: isCurrent ? 'var(--vt-brand-primary)' : tokens.headerCardBg,
    iconBoxBorder: isCurrent ? 'none' : tokens.panelBorder,
    iconColor: isCurrent ? 'var(--vt-brand-contrast)' : tokens.accentText,
  }
}

const navLinkStyle = (
  active,
  navTextColor = 'var(--vt-brand-contrast)',
  navActiveBg = 'var(--vt-brand-nav-active)',
  navBorder = 'var(--vt-brand-nav-border)'
) => ({
  color: navTextColor,
  backgroundColor: active ? navActiveBg : 'transparent',
  border: active ? `1px solid ${navBorder}` : '1px solid transparent',
})

function DesktopNavDropdown({ group, currentPath, isOpen, tokens, navTextColor, navActiveBg, navBorder, onToggle, onOpen, onClose }) {
  const isGroupActive = group.items.some(item => item.path === currentPath)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        onMouseEnter={onOpen}
        className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap cursor-pointer hover:bg-white/10 active:bg-white/20"
        style={navLinkStyle(isGroupActive || isOpen, navTextColor, navActiveBg, navBorder)}
      >
        <span>{group.label}</span>
        <span
          className="material-symbols-outlined transition-transform duration-200"
          style={{ fontSize: '16px', color: navTextColor, transform: isOpen ? 'rotate(180deg)' : 'none' }}
        >
          expand_more
        </span>
      </button>

      {isOpen && (
        <div
          className="absolute left-1/2 -translate-x-1/2 mt-2 w-80 rounded-xl p-2 z-[100] transition-colors duration-150"
          style={{
            backgroundColor: tokens.panelBg,
            border: tokens.panelBorder,
            boxShadow: tokens.panelShadow,
          }}
          onMouseLeave={onClose}
        >
          <div
            className="px-3 py-2 mb-1.5 rounded-lg flex items-center justify-between"
            style={{ backgroundColor: tokens.headerCardBg, border: tokens.panelBorder }}
          >
            <span className="uppercase tracking-wider text-[11px] font-extrabold" style={{ color: tokens.textPrimary }}>
              {group.label}
            </span>
            <span
              className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded"
              style={{ color: tokens.accentText, backgroundColor: tokens.badgeBg, border: tokens.badgeBorder }}
            >
              {group.items.length} MODULES
            </span>
          </div>

          <div className="space-y-1">
            {group.items.map((item) => {
              const isCurrent = currentPath === item.path
              const itemVis = getNavItemVisuals(isCurrent, tokens)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-lg transition-all duration-150"
                  style={{
                    backgroundColor: itemVis.backgroundColor,
                    border: itemVis.border,
                    color: itemVis.color,
                  }}
                  onMouseEnter={e => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = tokens.hoverBg
                      e.currentTarget.style.borderColor = tokens.dividerColor
                      e.currentTarget.style.color = tokens.accentText
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = 'transparent'
                      e.currentTarget.style.borderColor = 'transparent'
                      e.currentTarget.style.color = tokens.textPrimary
                    }
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: itemVis.iconBoxBg, border: itemVis.iconBoxBorder }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '18px', color: itemVis.iconColor }}>
                      {item.icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0"
                          style={{ backgroundColor: tokens.badgeBg, border: tokens.badgeBorder, color: tokens.accentText }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] mt-0.5 line-clamp-1" style={{ color: tokens.textMuted }}>
                      {item.desc}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function UserAccountMenu({ currentUser, role, userMenuOpen, tokens, onToggle, onClose, onSwitchPersona, onLogout }) {
  const canViewDashboard = ['GARAGE_OWNER', 'LEAD_TECHNICIAN'].includes(role)
  const isPlatformAdmin = role === 'ADMIN'
  const avatarInitial = currentUser.fullName ? currentUser.fullName.charAt(0) : 'U'

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all duration-150 cursor-pointer hover:opacity-90"
        style={{
          backgroundColor: 'var(--vt-brand-nav-subbg)',
          border: '1px solid var(--vt-brand-nav-border)',
          color: 'var(--vt-brand-contrast)',
        }}
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs"
          style={{
            backgroundColor: 'var(--vt-brand-nav-active)',
            border: '1.5px solid var(--vt-brand-nav-border)',
            color: 'var(--vt-brand-contrast)',
          }}
        >
          {avatarInitial}
        </div>
        <div className="hidden md:block text-left">
          <div className="text-xs font-bold truncate max-w-[120px]">
            {currentUser.fullName || currentUser.username}
          </div>
          <div className="text-[9px] font-mono font-bold uppercase tracking-wider truncate opacity-80">
            {role.replace('_', ' ')}
          </div>
        </div>
        <span className="material-symbols-outlined text-sm">expand_more</span>
      </button>

      {userMenuOpen && (
        <div
          className="absolute right-0 mt-2 w-56 rounded-xl p-2 z-[110] shadow-xl animate-in fade-in transition-colors duration-150"
          style={{ backgroundColor: tokens.panelBg, border: tokens.panelBorder, boxShadow: tokens.panelShadow }}
        >
          <div className="p-2.5 border-b mb-1" style={{ borderColor: tokens.dividerColor }}>
            <p className="text-xs font-bold" style={{ color: tokens.textPrimary }}>{currentUser.fullName}</p>
            <p className="text-[10px] font-mono truncate" style={{ color: tokens.textMuted }}>{currentUser.email || currentUser.username}</p>
            <span
              className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase"
              style={{
                backgroundColor: tokens.badgeBg,
                color: getRoleBadgeTextColor(role, tokens),
                border: tokens.badgeBorder,
              }}
            >
              {role}
            </span>
          </div>

          <Link
            to="/account"
            onClick={onClose}
            className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium transition-colors"
            style={{ color: tokens.textSecondary }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = tokens.hoverBg
              e.currentTarget.style.color = tokens.accentText
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = 'transparent'
              e.currentTarget.style.color = tokens.textSecondary
            }}
          >
            <span className="material-symbols-outlined text-base" style={{ color: tokens.accentText }}>account_circle</span>
            <span>My Account &amp; Builds</span>
          </Link>

          {isPlatformAdmin && (
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium transition-colors"
              style={{ color: tokens.textSecondary }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = tokens.hoverBg
                e.currentTarget.style.color = tokens.accentText
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'transparent'
                e.currentTarget.style.color = tokens.textSecondary
              }}
            >
              <span className="material-symbols-outlined text-base" style={{ color: '#EF4444' }}>admin_panel_settings</span>
              <span>Platform Admin</span>
            </Link>
          )}

          {canViewDashboard && (
            <Link
              to="/dashboard"
              onClick={onClose}
              className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium transition-colors"
              style={{ color: tokens.textSecondary }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = tokens.hoverBg
                e.currentTarget.style.color = tokens.accentText
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = 'transparent'
                e.currentTarget.style.color = tokens.textSecondary
              }}
            >
              <span className="material-symbols-outlined text-base" style={{ color: tokens.accentText }}>dashboard</span>
              <span>Dashboard</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onSwitchPersona}
            className="w-full flex items-center gap-2 p-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            style={{ color: tokens.textSecondary }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = tokens.hoverBg
              e.currentTarget.style.color = '#16A34A'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = 'transparent'
              e.currentTarget.style.color = tokens.textSecondary
            }}
          >
            <span className="material-symbols-outlined text-base" style={{ color: '#16A34A' }}>switch_account</span>
            <span>Switch Demo Persona</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 p-2 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] dark:hover:bg-[#DC2626]/20 transition-colors cursor-pointer border-t mt-1 pt-2"
            style={{ borderColor: tokens.dividerColor }}
          >
            <span className="material-symbols-outlined text-base">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  )
}

function getMobileLinkStyle(active, tokens) {
  return {
    fontFamily: "'Montserrat', sans-serif",
    backgroundColor: active ? tokens.activeBg : 'transparent',
    color: active ? tokens.accentText : tokens.textPrimary,
    border: active ? tokens.activeBorder : '1px solid transparent',
  }
}

function MobileNavDrawer({ filteredGroups, currentPath, currentUser, role, isDark, tokens, onClose, onCartClick }) {
  return (
    <div
      className="lg:hidden px-4 py-4 space-y-4 max-h-[85vh] overflow-y-auto transition-colors duration-150"
      style={{ backgroundColor: tokens.panelBg, borderTop: tokens.panelBorder, color: tokens.textPrimary }}
    >
      <div
        className="flex items-center justify-between p-2.5 rounded-lg"
        style={{ backgroundColor: tokens.headerCardBg, border: tokens.panelBorder }}
      >
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-sm" style={{ color: tokens.accentText }}>
            {isDark ? 'dark_mode' : 'light_mode'}
          </span>
          <span className="text-xs font-bold" style={{ color: tokens.textPrimary }}>
            {isDark ? 'Dark Mode' : 'Light Mode'}
          </span>
        </div>
        <ThemeToggle />
      </div>

      <Link
        to="/"
        onClick={onClose}
        className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold"
        style={getMobileLinkStyle(currentPath === '/', tokens)}
      >
        <span className="material-symbols-outlined" style={{ fontSize: '17px', color: tokens.accentText }}>home</span>
        <span>Platform Landing</span>
      </Link>

      {filteredGroups.map((group) => (
        <div key={group.groupId} className="space-y-1">
          <div
            className="px-3 py-1 text-[10px] uppercase tracking-widest font-extrabold flex items-center gap-2"
            style={{ color: tokens.accentText }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>{group.icon}</span>
            <span>{group.label}</span>
          </div>
          <div className="space-y-1 pl-1">
            {group.items.map((item) => {
              const isCurrent = currentPath === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors"
                  style={{
                    fontFamily: "'Montserrat', sans-serif",
                    color: isCurrent ? tokens.accentText : tokens.textSecondary,
                    backgroundColor: isCurrent ? tokens.activeBg : 'transparent',
                    borderLeft: `3px solid ${isCurrent ? 'var(--vt-brand-primary)' : 'transparent'}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '17px', color: isCurrent ? tokens.accentText : tokens.textMuted }}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold"
                      style={{ backgroundColor: tokens.badgeBg, border: tokens.badgeBorder, color: tokens.accentText }}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={onCartClick}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold transition-all text-left"
        style={getMobileLinkStyle(currentPath === '/cart', tokens)}
      >
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined" style={{ fontSize: '17px', color: tokens.accentText }}>shopping_cart</span>
          <span>Parts Cart &amp; Checkout</span>
        </div>
        {currentUser ? (
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#0213B2] text-white">4</span>
        ) : (
          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 border border-amber-500/40 flex items-center gap-1">
            <span className="material-symbols-outlined text-[10px]">lock</span>
            <span>SIGN IN</span>
          </span>
        )}
      </button>

      <Link
        to="/knowledge"
        onClick={onClose}
        className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors"
        style={getMobileLinkStyle(currentPath === '/knowledge', tokens)}
      >
        <span className="material-symbols-outlined" style={{ fontSize: '17px', color: tokens.accentText }}>menu_book</span>
        <span>Knowledge Hub</span>
      </Link>

      {currentUser && role === 'ADMIN' && (
        <Link
          to="/admin"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors"
          style={getMobileLinkStyle(currentPath === '/admin', tokens)}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '17px', color: '#EF4444' }}>admin_panel_settings</span>
          <span>Platform Admin</span>
        </Link>
      )}

      {currentUser && (
        <Link
          to="/account"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors"
          style={getMobileLinkStyle(currentPath === '/account', tokens)}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '17px', color: tokens.accentText }}>account_circle</span>
          <span>My Account &amp; Builds</span>
        </Link>
      )}
    </div>
  )
}

export default function UnifiedNavbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser, role, garage, logout } = useAuth()
  const { isDark } = useTheme()
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [brandingSyncTick, setBrandingSyncTick] = useState(0)
  const navRef = useRef(null)

  useEffect(() => {
    const onBrandUpdate = () => setBrandingSyncTick((t) => t + 1)
    window.addEventListener('vt:garage-branding-updated', onBrandUpdate)
    return () => window.removeEventListener('vt:garage-branding-updated', onBrandUpdate)
  }, [])

  const filteredGroups = getFilteredNavGroups(currentUser, role)
  const tokens = getNavThemeTokens(isDark)

  const navBgColor = 'var(--vt-brand-primary)'
  const navTextColor = 'var(--vt-brand-contrast)'
  const navActiveBg = 'var(--vt-brand-nav-active)'
  const navBorder = 'var(--vt-brand-nav-border)'
  const navSubBg = 'var(--vt-brand-nav-subbg)'
  const navDivider = 'var(--vt-brand-nav-divider)'

  const garageIdKey = garage?.garageId || 'default'
  const isProfileReset = brandingSyncTick >= 0 && typeof window !== 'undefined' && localStorage.getItem(`vt_profile_reset_${garageIdKey}`) === '1'
  const isProfileSaved = brandingSyncTick >= 0 && typeof window !== 'undefined' && localStorage.getItem(`vt_profile_saved_${garageIdKey}`) === '1'
  const hasCustomGarageLogo = Boolean(currentUser && garage?.logoUrl && !garage.logoUrl.endsWith('/images/logo.jpg'))
  const hasCustomColor = Boolean(currentUser && garage?.primaryColor && garage.primaryColor.trim().toUpperCase() !== '#0213B2')
  const canHidePlatformBrand = Boolean(currentUser && garage?.hidePlatformBrandAllowed && garage?.hidePlatformBrand)
  const workshopDisplayName = currentUser ? (garage?.displayName || garage?.garageName) : null
  const showCustomNavbarBrand = Boolean(
    currentUser &&
    garage &&
    !isProfileReset &&
    (hasCustomGarageLogo || hasCustomColor || canHidePlatformBrand || isProfileSaved)
  )

  useEffect(() => {
    setActiveDropdown(null)
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    function handleClickOutside(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setActiveDropdown(null)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleCartClick = () => {
    setMobileMenuOpen(false)
    if (!currentUser) {
      void navigate('/login', { state: { from: '/cart' } })
      return
    }
    void navigate('/cart')
  }

  return (
    <header
      ref={navRef}
      style={{
        backgroundColor: navBgColor,
        color: navTextColor,
        borderBottom: `1px solid ${navDivider}`,
      }}
      className="sticky top-0 z-50 h-16 shadow-md select-none transition-colors duration-200"
    >
      <div className="w-full px-5 lg:px-8 xl:px-12 h-full flex items-center justify-between gap-4 xl:gap-8">
        <div className="shrink-0">
          <Link to="/" className="flex items-center gap-3 group" aria-label={showCustomNavbarBrand ? (workshopDisplayName || 'Workshop Home') : 'Virtual Tune — Home'}>
            {showCustomNavbarBrand ? (
              <>
                {hasCustomGarageLogo && (
                  <img
                    src={resolveGarageAssetUrl(garage?.logoUrl)}
                    crossOrigin="anonymous"
                    alt={`${workshopDisplayName || 'Workshop'} Logo`}
                    className="block w-auto transition-transform duration-200 group-hover:scale-[1.03]"
                    style={{ height: '42px', maxWidth: '175px', objectFit: 'contain', objectPosition: 'left center' }}
                  />
                )}
                <div className="leading-tight max-w-[260px]">
                  <span
                    className="block text-[15px] font-extrabold tracking-tight truncate uppercase"
                    style={{ fontFamily: "'Montserrat', sans-serif", color: navTextColor }}
                  >
                    {workshopDisplayName}
                  </span>
                  {!canHidePlatformBrand && (
                    <span
                      className="block text-[11px] font-mono font-medium tracking-wide opacity-90 truncate"
                      style={{ color: navTextColor }}
                    >
                      Powered by VIRTUAL TUNE
                    </span>
                  )}
                </div>
              </>
            ) : (
              <img
                src={logoImg}
                alt="Virtual Tune Logo"
                className="block w-auto transition-transform duration-200 group-hover:scale-[1.02]"
                style={{ height: '46px', maxWidth: '240px', objectFit: 'contain', objectPosition: 'left center' }}
              />
            )}
          </Link>
        </div>

        <nav
          className="hidden lg:flex flex-1 items-center justify-center gap-2 xl:gap-3"
          style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '13.5px', fontWeight: 600 }}
        >
          {filteredGroups.map((group) => (
            <DesktopNavDropdown
              key={group.groupId}
              group={group}
              currentPath={location.pathname}
              isOpen={activeDropdown === group.groupId}
              tokens={tokens}
              navTextColor={navTextColor}
              navActiveBg={navActiveBg}
              navBorder={navBorder}
              onToggle={() => setActiveDropdown(prev => (prev === group.groupId ? null : group.groupId))}
              onOpen={() => setActiveDropdown(group.groupId)}
              onClose={() => setActiveDropdown(null)}
            />
          ))}

          <Link
            to="/knowledge"
            className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap hover:bg-white/10 active:bg-white/20"
            style={navLinkStyle(location.pathname === '/knowledge', navTextColor, navActiveBg, navBorder)}
          >
            <span>Knowledge</span>
          </Link>

          {role === 'ADMIN' && (
            <Link
              to="/admin"
              className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap hover:bg-white/10 active:bg-white/20"
              style={navLinkStyle(location.pathname === '/admin', navTextColor, navActiveBg, navBorder)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px', color: navTextColor }}>admin_panel_settings</span>
              <span>Platform Admin</span>
            </Link>
          )}
        </nav>

        <div className="shrink-0 flex items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <button
            type="button"
            onClick={handleCartClick}
            className="relative flex items-center justify-center p-2 rounded-lg transition-all duration-150 cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: location.pathname === '/cart' ? navActiveBg : navSubBg,
              border: location.pathname === '/cart' ? `1.5px solid ${navTextColor}` : `1px solid ${navBorder}`,
              color: navTextColor,
            }}
            title={currentUser ? 'Parts Cart & B2B Procurement' : 'Sign in required to view Cart'}
          >
            <span className="material-symbols-outlined text-lg" style={{ color: navTextColor }}>shopping_cart</span>
            {currentUser ? (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 text-[9px] font-bold font-mono rounded-full flex items-center justify-center text-white shadow-xs"
                style={{ backgroundColor: '#EF4444' }}
              >
                4
              </span>
            ) : (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white shadow bg-amber-500/90"
                title="Sign in required"
              >
                <span className="material-symbols-outlined text-[10px]">lock</span>
              </span>
            )}
          </button>

          {currentUser ? (
            <UserAccountMenu
              currentUser={currentUser}
              role={role}
              userMenuOpen={userMenuOpen}
              tokens={tokens}
              onToggle={() => setUserMenuOpen(prev => !prev)}
              onClose={() => setUserMenuOpen(false)}
              onSwitchPersona={() => {
                setUserMenuOpen(false)
                void logout().then(() => navigate('/login'))
              }}
              onLogout={() => {
                setUserMenuOpen(false)
                void logout().then(() => navigate('/login'))
              }}
            />
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-['Montserrat'] uppercase tracking-wider transition-all duration-150 hover:opacity-90 shadow-xs"
              style={{
                backgroundColor: navSubBg,
                border: `1px solid ${navBorder}`,
                color: navTextColor,
              }}
            >
              <span className="material-symbols-outlined text-base" style={{ color: navTextColor }}>login</span>
              <span>SIGN IN</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="lg:hidden p-2 rounded-lg transition-colors hover:opacity-90"
            style={{ color: navTextColor, backgroundColor: navSubBg, border: `1px solid ${navBorder}` }}
            aria-label="Toggle Navigation Menu"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <MobileNavDrawer
          filteredGroups={filteredGroups}
          currentPath={location.pathname}
          currentUser={currentUser}
          role={role}
          isDark={isDark}
          tokens={tokens}
          onClose={() => setMobileMenuOpen(false)}
          onCartClick={handleCartClick}
        />
      )}
    </header>
  )
}
