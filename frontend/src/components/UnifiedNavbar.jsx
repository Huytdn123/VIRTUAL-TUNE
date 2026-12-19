import React, { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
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
      accentText: '#93C5FD',
      activeBg: '#161C3B',
      activeBorder: '1px solid #282A3A',
      hoverBg: '#1E202C',
      badgeBg: '#161C3B',
      badgeBorder: '1px solid #282A3A',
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
    accentText: '#0213B2',
    activeBg: '#EEF2FF',
    activeBorder: '1px solid #CBD5E1',
    hoverBg: '#F1F5F9',
    badgeBg: '#EEF2FF',
    badgeBorder: '1px solid #CBD5E1',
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
    iconBoxBg: isCurrent ? '#0213B2' : tokens.headerCardBg,
    iconBoxBorder: isCurrent ? 'none' : tokens.panelBorder,
    iconColor: isCurrent ? '#ffffff' : tokens.accentText,
  }
}

const navLinkStyle = (active) => ({
  color: '#FFFFFF',
  backgroundColor: active ? '#06169B' : 'transparent',
  border: active ? '1px solid rgba(255, 255, 255, 0.35)' : '1px solid transparent',
})

function DesktopNavDropdown({ group, currentPath, isOpen, tokens, onToggle, onOpen, onClose }) {
  const isGroupActive = group.items.some(item => item.path === currentPath)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        onMouseEnter={onOpen}
        className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap cursor-pointer hover:bg-[#0115BC] active:bg-[#06169B]"
        style={navLinkStyle(isGroupActive || isOpen)}
      >
        <span>{group.label}</span>
        <span
          className="material-symbols-outlined transition-transform duration-200"
          style={{ fontSize: '16px', color: '#FFFFFF', transform: isOpen ? 'rotate(180deg)' : 'none' }}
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
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all duration-150 cursor-pointer hover:bg-[#0115BC]"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)', border: '1px solid rgba(255, 255, 255, 0.3)' }}
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            border: '1.5px solid rgba(255, 255, 255, 0.6)',
            color: '#FFFFFF',
          }}
        >
          {avatarInitial}
        </div>
        <div className="hidden md:block text-left">
          <div className="text-xs font-bold text-white truncate max-w-[120px]">
            {currentUser.fullName || currentUser.username}
          </div>
          <div className="text-[9px] font-mono font-bold uppercase tracking-wider truncate text-white/80">
            {role.replace('_', ' ')}
          </div>
        </div>
        <span className="material-symbols-outlined text-white text-sm">expand_more</span>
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
        <span className="material-symbols-outlined" style={{ fontSize: '17px', color: '#0213B2' }}>home</span>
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
                    borderLeft: `3px solid ${isCurrent ? '#0213B2' : 'transparent'}`,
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
  const { currentUser, role, logout } = useAuth()
  const { isDark } = useTheme()
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const navRef = useRef(null)

  const filteredGroups = getFilteredNavGroups(currentUser, role)
  const tokens = getNavThemeTokens(isDark)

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
      style={{ backgroundColor: '#0213B2', borderBottom: '1px solid rgba(255, 255, 255, 0.15)' }}
      className="sticky top-0 z-50 h-16 text-white shadow-md select-none"
    >
      <div className="w-full px-5 lg:px-8 xl:px-12 h-full flex items-center justify-between gap-4 xl:gap-8">
        <div className="shrink-0">
          <Link to="/" className="block group" aria-label="Virtual Tune — Home">
            <img
              src={logoImg}
              alt="Virtual Tune Logo"
              className="block w-auto transition-transform duration-200 group-hover:scale-[1.02]"
              style={{ height: '46px', maxWidth: '240px', objectFit: 'contain', objectPosition: 'left center' }}
            />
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
              onToggle={() => setActiveDropdown(prev => (prev === group.groupId ? null : group.groupId))}
              onOpen={() => setActiveDropdown(group.groupId)}
              onClose={() => setActiveDropdown(null)}
            />
          ))}

          <Link
            to="/knowledge"
            className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap hover:bg-[#0115BC] active:bg-[#06169B]"
            style={navLinkStyle(location.pathname === '/knowledge')}
          >
            <span>Knowledge</span>
          </Link>

          {role === 'ADMIN' && (
            <Link
              to="/admin"
              className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap hover:bg-[#0115BC] active:bg-[#06169B]"
              style={navLinkStyle(location.pathname === '/admin')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#FFFFFF' }}>admin_panel_settings</span>
              <span>Platform Admin</span>
            </Link>
          )}
        </nav>

        <div className="shrink-0 flex items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <button
            type="button"
            onClick={handleCartClick}
            className="relative flex items-center justify-center p-2 rounded-lg transition-all duration-150 cursor-pointer hover:bg-[#0115BC]"
            style={{
              backgroundColor: location.pathname === '/cart' ? '#06169B' : 'rgba(255, 255, 255, 0.18)',
              border: location.pathname === '/cart' ? '1.5px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.3)',
              color: '#FFFFFF',
            }}
            title={currentUser ? 'Parts Cart & B2B Procurement' : 'Sign in required to view Cart'}
          >
            <span className="material-symbols-outlined text-lg" style={{ color: '#FFFFFF' }}>shopping_cart</span>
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
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-['Montserrat'] uppercase tracking-wider transition-all duration-150 hover:bg-[#0115BC] active:bg-[#06169B] shadow-xs"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.4)',
                color: '#ffffff',
              }}
            >
              <span className="material-symbols-outlined text-base" style={{ color: '#ffffff' }}>login</span>
              <span>SIGN IN</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="lg:hidden p-2 rounded-lg transition-colors hover:bg-[#0115BC]"
            style={{ color: '#FFFFFF', backgroundColor: 'rgba(255, 255, 255, 0.18)', border: '1px solid rgba(255, 255, 255, 0.3)' }}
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
