import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

const ONBOARDING_STEPS = [
  {
    id: 'profile',
    title: 'Workshop Profile & Branding',
    desc: 'Set your workshop address, contact info, logo, and theme color for quotes.',
    path: '/profile',
    cta: 'Open Profile',
    icon: 'storefront'
  },
  {
    id: 'team',
    title: 'Invite Team Members',
    desc: 'Add Lead Technicians or Sales Advisors to collaborate in your workshop.',
    path: '/account?tab=team',
    cta: 'Manage Team',
    icon: 'group_add'
  },
  {
    id: 'build',
    title: 'Create First 3D Build',
    desc: 'Configure paint, forged wheels, and aero parts inside the 3D Studio.',
    path: '/configurator',
    cta: 'Open 3D Studio',
    icon: 'view_in_ar'
  },
  {
    id: 'quotation',
    title: 'Issue First Quotation',
    desc: 'Generate a branded customer quote and track approval status.',
    path: '/quotation',
    cta: 'Create Quote',
    icon: 'request_quote'
  }
]

function computeAutoCompleted(garage, summary, quotationsCount) {
  const auto = {}
  const gid = garage?.garageId || 'default'
  const isReset = typeof window !== 'undefined' && localStorage.getItem(`vt_profile_reset_${gid}`) === '1'
  const isSaved = typeof window !== 'undefined' && localStorage.getItem(`vt_profile_saved_${gid}`) === '1'
  const hasAddress = Boolean(garage?.address && garage.address.trim())
  const hasPhone = Boolean(garage?.phone && garage.phone.trim())
  const hasCustomLogo = Boolean(garage?.logoUrl && !garage.logoUrl.endsWith('/images/logo.jpg'))
  const hasCustomColor = Boolean(
    garage?.primaryColor && garage.primaryColor.trim().toUpperCase() !== '#0213B2'
  )
  const hasHideBrand = Boolean(garage?.hidePlatformBrandAllowed && garage?.hidePlatformBrand)
  if (!isReset && hasAddress && hasPhone && (hasCustomLogo || hasCustomColor || hasHideBrand || isSaved)) {
    auto.profile = true
  }
  if ((summary?.occupiedStaffSeats ?? 0) > 0) {
    auto.team = true
  }
  if ((summary?.savedBuildsCount ?? 0) > 0) {
    auto.build = true
  }
  if ((quotationsCount ?? 0) > 0) {
    auto.quotation = true
  }
  return auto
}

function getStatusBadgeLabel(subscription, trialDaysRemaining) {
  const effectiveStatus = (subscription?.effectiveStatus || '').toUpperCase()
  const planName = subscription?.planName || (subscription?.planCode ? subscription.planCode.charAt(0) + subscription.planCode.slice(1).toLowerCase() : 'Starter')

  if (effectiveStatus === 'TRIAL') {
    const days = Math.max(0, Number(trialDaysRemaining ?? subscription?.daysRemaining ?? 0))
    return {
      text: days > 0 ? `Quick Start • ${days}-day ${planName} trial left` : `Quick Start • ${planName} trial ends today`,
      cls: 'bg-blue-50 text-[#0213B2] border-[#0213B2]/20 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60'
    }
  }
  if (effectiveStatus === 'ACTIVE') {
    return {
      text: `Quick Start • ${planName} Plan · Active`,
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
    }
  }
  if (effectiveStatus === 'EXPIRED' || effectiveStatus === 'LOCKED') {
    return {
      text: `Quick Start • ${planName} Plan · Read-Only`,
      cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
    }
  }
  return {
    text: `Quick Start • ${planName} Plan`,
    cls: 'bg-[#EEF2FF] text-[#0213B2] border-[#0213B2]/20 dark:bg-[#1E293B] dark:text-[#60A5FA] dark:border-[#60A5FA]/30'
  }
}

export default function OnboardingChecklistCard({
  garage,
  subscription,
  trialDaysRemaining,
  summary,
  quotationsCount = 0,
  onDismiss
}) {
  const navigate = useNavigate()
  const storageKey = `vt_onboarding_done_${garage?.garageId || 'default'}`

  const [manualIds, setManualIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
      setManualIds(Array.isArray(saved) ? saved : [])
    } catch {
      setManualIds([])
    }
  }, [storageKey])

  const autoCompleted = useMemo(
    () => computeAutoCompleted(garage, summary, quotationsCount),
    [garage, summary, quotationsCount]
  )

  const toggleStep = (id) => {
    if (autoCompleted[id]) return
    setManualIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  const completedCount = ONBOARDING_STEPS.filter(
    (s) => Boolean(autoCompleted[s.id] || manualIds.includes(s.id))
  ).length
  const percent = Math.round((completedCount / ONBOARDING_STEPS.length) * 100)
  const badge = getStatusBadgeLabel(subscription, trialDaysRemaining)
  const workshopName = garage?.displayName || garage?.garageName || 'your workshop'

  return (
    <section
      className="rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-4"
      data-preserve-white="true"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.cls}`}>
              {badge.text}
            </span>
            <span className="text-xs font-mono font-bold text-[#0213B2] dark:text-[#60A5FA]">
              {completedCount}/{ONBOARDING_STEPS.length} Completed ({percent}%)
            </span>
          </div>
          <h2 className="text-lg font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC] truncate">
            Welcome {workshopName} to VIRTUAL TUNE
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track your workspace setup. Completed steps update automatically as your workshop grows.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E202C] self-start transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-sm">close</span>
          <span>Dismiss</span>
        </button>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#282A3A] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#0213B2] transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
        {ONBOARDING_STEPS.map((step) => {
          const isAuto = Boolean(autoCompleted[step.id])
          const done = isAuto || manualIds.includes(step.id)
          return (
            <div
              key={step.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                done
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-slate-50 dark:bg-[#1B1D28] border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2]/40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  disabled={isAuto}
                  aria-label={done ? `${step.title} completed` : `Mark ${step.title} as complete`}
                  className={`mt-0.5 shrink-0 transition-colors ${
                    done
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-[#0213B2] dark:text-[#60A5FA] cursor-pointer'
                  } ${isAuto ? 'cursor-default' : ''}`}
                >
                  <span className="material-symbols-outlined text-lg">
                    {done ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className={`text-xs font-bold ${done ? 'text-emerald-900 dark:text-emerald-200' : 'text-[#111827] dark:text-[#F8FAFC]'}`}>
                      {step.title}
                    </h3>
                    {done && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                        Done
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void navigate(step.path)}
                className={`text-xs font-semibold hover:underline inline-flex items-center gap-1 self-start cursor-pointer ${
                  done
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#0213B2] dark:text-[#60A5FA]'
                }`}
              >
                <span>{done ? 'View Settings' : step.cta}</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
