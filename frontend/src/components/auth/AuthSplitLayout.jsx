import React from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../contexts/ThemeContext'

const logoImg = '/images/logo.jpg'

const PLATFORM_HIGHLIGHTS = [
  {
    icon: 'workspace_premium',
    title: '14-Day Free Trial with Full Pro Features',
    desc: 'Up to 15 staff seats, 6 service bays, 500 saved 3D builds, and custom workshop white-label branding.'
  },
  {
    icon: 'view_in_ar',
    title: '3D Consultation & Compliance Check',
    desc: 'Visualize builds live at the consultation desk, verify physical fitment, and surface road-legal warnings.'
  },
  {
    icon: 'shield_lock',
    title: 'Per-Garage Data Isolation & Session Security',
    desc: 'Role-based access for Owner, Lead Technician, and Staff (Sales / Technician) with email-only invitations.'
  }
]

const PRICING_TIERS = [
  { name: 'Starter', price: '499,000đ', sub: '5 seats · 2 bays' },
  { name: 'Pro', price: '899,000đ', sub: '15 seats · 6 bays', highlight: true },
  { name: 'Business', price: '1,490,000đ', sub: 'Unlimited' }
]

export function evaluatePasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '', barColor: 'bg-slate-400', textColor: 'text-slate-600 dark:text-slate-300' }
  let score = 0
  if (pwd.length >= 8) score += 1
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1
  if (/\d/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 1

  if (pwd.length < 8 || score <= 1) {
    return { score: 1, label: 'Weak (min 8 chars)', barColor: 'bg-red-500', textColor: 'text-red-600 dark:text-red-300' }
  }
  if (score === 2) {
    return { score: 2, label: 'Fair', barColor: 'bg-amber-500', textColor: 'text-amber-600 dark:text-amber-300' }
  }
  if (score === 3) {
    return { score: 3, label: 'Strong', barColor: 'bg-emerald-500', textColor: 'text-emerald-600 dark:text-emerald-300' }
  }
  return { score: 4, label: 'Very Strong', barColor: 'bg-[#0213B2] dark:bg-[#60A5FA]', textColor: 'text-[#0213B2] dark:text-[#93C5FD]' }
}

export function extractRelativePath(fullUrl) {
  if (!fullUrl) return '/'
  try {
    const parsed = new URL(fullUrl)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return fullUrl
  }
}

export function authInputClass(hasError) {
  return `w-full h-12 px-4 rounded-[12px] bg-[#F8FAFC] dark:bg-[#1B1E2E] text-sm font-sans text-[#111827] dark:text-white placeholder-slate-400 border transition-all focus:outline-none ${
    hasError
      ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/25'
      : 'border-slate-300 dark:border-white/20 focus:border-[#0213B2] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#0213B2]/20 dark:focus:ring-[#60A5FA]/30'
  }`
}

export function AuthFieldError({ message }) {
  if (!message) return null
  return (
    <p className="mt-1.5 text-xs text-red-600 dark:text-red-300 flex items-center gap-1.5" role="alert">
      <span className="material-symbols-outlined text-sm shrink-0">error</span>
      <span>{message}</span>
    </p>
  )
}

export function PasswordStrengthMeter({ password }) {
  if (!password) {
    return (
      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
        Minimum 8 characters. Combine uppercase, lowercase, numbers, or symbols.
      </p>
    )
  }
  const strength = evaluatePasswordStrength(password)
  return (
    <div className="mt-2 space-y-1">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-colors ${
              strength.score >= level ? strength.barColor : 'bg-slate-200 dark:bg-white/10'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600 dark:text-slate-300">Password strength:</span>
        <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
      </div>
    </div>
  )
}

export function DevPreviewLinkBox({ link, label = 'Open Preview Link (Dev)' }) {
  if (!link) return null
  return (
    <div className="p-4 rounded-[12px] bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-400/40 space-y-2.5 text-left">
      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-200">
        <span className="material-symbols-outlined text-base">developer_mode</span>
        <span>Email Preview Box (Dev Mode)</span>
      </div>
      <p className="text-xs text-amber-900 dark:text-amber-100 leading-relaxed break-all">
        Development mode runs without an external SMTP server. Click below to open the generated link:
      </p>
      <Link
        to={extractRelativePath(link)}
        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-semibold transition-colors"
      >
        <span className="material-symbols-outlined text-sm">open_in_new</span>
        <span>{label}</span>
      </Link>
    </div>
  )
}

export default function AuthSplitLayout({
  badgeText = '14-Day Free Trial',
  title,
  subtitle,
  children,
  footerSlot
}) {
  const { isDark } = useTheme()

  return (
    <div
      data-no-global-intercept="true"
      className={`flex-1 min-h-[calc(100vh-64px)] flex items-stretch transition-colors duration-200 ${
        isDark ? 'bg-[#090B12] text-white' : 'bg-[#F3F5FA] text-[#111827]'
      }`}
    >
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12">
        <aside
          className={`hidden lg:flex lg:col-span-5 flex-col justify-between p-10 xl:p-12 border-r transition-colors duration-200 ${
            isDark
              ? 'bg-gradient-to-b from-[#0E1538] via-[#0B1028] to-[#090B12] border-white/10 text-white'
              : 'bg-gradient-to-b from-[#E8EDFF] via-[#EEF2FF] to-[#F3F5FA] border-slate-200 text-[#111827]'
          }`}
        >
          <div className="space-y-7">
            <div className="flex items-center gap-3">
              <img
                src={logoImg}
                alt="VIRTUAL TUNE"
                className="h-11 w-auto rounded-xl border border-slate-300 dark:border-white/15 object-contain"
              />
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  isDark
                    ? 'bg-[#60A5FA]/15 text-[#BFDBFE] border-[#60A5FA]/30'
                    : 'bg-white text-[#0213B2] border-[#0213B2]/25'
                }`}
              >
                <span className="material-symbols-outlined text-sm">verified</span>
                <span>{badgeText}</span>
              </span>
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl xl:text-[26px] font-extrabold font-['Montserrat'] leading-snug">
                3D Visualization &amp; Workshop Management Platform
              </h2>
              <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Help clients visualize exact builds at the consultation desk, verify fitment compatibility, generate quotations, and dispatch service bays in one unified system.
              </p>
            </div>

            <div className="space-y-5 pt-1">
              {PLATFORM_HIGHLIGHTS.map((item) => (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isDark ? 'bg-white/10 text-[#93C5FD]' : 'bg-[#0213B2]/10 text-[#0213B2]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg">{item.icon}</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`pt-8 space-y-3 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
            <p className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              Transparent Subscription Plans (VND / month):
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`p-3 rounded-xl border ${
                    tier.highlight
                      ? isDark
                        ? 'bg-[#0213B2]/35 border-[#60A5FA]/60'
                        : 'bg-[#0213B2] text-white border-[#0213B2]'
                      : isDark
                        ? 'bg-white/5 border-white/15'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="text-xs font-semibold opacity-90">{tier.name}</div>
                  <div className="text-sm font-extrabold mt-0.5">{tier.price}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">{tier.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-8 sm:px-8 lg:px-12">
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 sm:p-8 shadow-xl space-y-6 transition-colors duration-200 ${
              isDark
                ? 'bg-[#12141E] border-white/15 text-white'
                : 'bg-white border-slate-200 text-[#111827]'
            }`}
          >
            <div className="space-y-1.5">
              <div className="lg:hidden flex items-center gap-2.5 mb-3">
                <img
                  src={logoImg}
                  alt="VIRTUAL TUNE"
                  className="h-9 w-auto rounded-lg border border-slate-200 dark:border-white/15"
                />
                <span className="text-xs font-semibold text-[#0213B2] dark:text-[#93C5FD]">
                  {badgeText}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold font-['Montserrat'] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            {footerSlot && (
              <div
                className={`pt-4 border-t text-xs ${
                  isDark ? 'border-white/10 text-slate-200' : 'border-slate-200 text-slate-700'
                }`}
              >
                {footerSlot}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
