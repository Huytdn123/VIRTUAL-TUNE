import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { garageApi, subscriptionApi, quotationApi } from '../services/api'
import DashboardTelemetryMetrics from '../components/dashboard/DashboardTelemetryMetrics'
import DashboardActiveBays from '../components/dashboard/DashboardActiveBays'
import DashboardFitmentMatrix from '../components/dashboard/DashboardFitmentMatrix'
import DashboardConsultations from '../components/dashboard/DashboardConsultations'
import OnboardingChecklistCard from '../components/dashboard/OnboardingChecklistCard'

function formatPlanStatusBadge(subscription, trialDaysRemaining) {
  const effectiveStatus = (subscription?.effectiveStatus || '').toUpperCase()
  const planName = subscription?.planName || (subscription?.planCode
    ? subscription.planCode.charAt(0) + subscription.planCode.slice(1).toLowerCase()
    : 'Pro')

  if (effectiveStatus === 'TRIAL') {
    const days = Math.max(0, Number(trialDaysRemaining ?? subscription?.daysRemaining ?? 0))
    return {
      text: days > 0 ? `${planName} • ${days}d Trial` : `${planName} • Trial Ending`,
      cls: 'bg-blue-50 text-[#0213B2] border-[#0213B2]/25 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
    }
  }
  if (effectiveStatus === 'ACTIVE') {
    return {
      text: `${planName} • Active`,
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    }
  }
  if (effectiveStatus === 'EXPIRED' || effectiveStatus === 'LOCKED') {
    return {
      text: `${planName} • Read-Only`,
      cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    }
  }
  return {
    text: `${planName} Plan`,
    cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1B1D28] dark:text-slate-300 dark:border-[#282A3A]',
  }
}

/**
 * GarageDashboardPage - Garage Operations & Executive Dashboard
 * Virtual Tune Automotive Precision System
 */
export default function GarageDashboardPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { role, garage, subscription, trialDaysRemaining } = useAuth()
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (searchParams.get('onboarding') === '1') return true
    return localStorage.getItem('vt_onboarding_dismissed') !== '1'
  })
  const [metrics, setMetrics] = useState(null)
  const [summary, setSummary] = useState(null)
  const [quotationsCount, setQuotationsCount] = useState(0)
  const [toastMessage, setToastMessage] = useState(null)

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  const fetchDashboardData = useCallback(async () => {
    try {
      const [metricsData, quotesData, subSummary] = await Promise.all([
        garageApi.getMetrics().catch(() => null),
        quotationApi.getAll().catch(() => []),
        role === 'GARAGE_OWNER' ? subscriptionApi.getMySummary().catch(() => null) : Promise.resolve(null),
      ])
      if (metricsData) setMetrics(metricsData)
      setQuotationsCount(Array.isArray(quotesData) ? quotesData.length : 0)
      if (subSummary) setSummary(subSummary)
    } catch (err) {
      console.warn('Unable to load garage metrics:', err)
    }
  }, [role])

  useEffect(() => {
    void fetchDashboardData()
  }, [fetchDashboardData])

  const formatVnd = (num) => {
    if (!num) return '0 ₫'
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num)
  }

  const activeSubscription = summary?.subscription || subscription
  const planBadge = formatPlanStatusBadge(activeSubscription, trialDaysRemaining)
  const workshopName = garage?.displayName || garage?.garageName || 'Your Workshop'

  return (
    <div className="bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC] antialiased min-h-[calc(100vh-64px)] flex flex-col font-['Inter',sans-serif] transition-colors duration-200">

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-[#0213B2] border border-white/20 text-white text-xs font-['Montserrat'] font-bold rounded-xl shadow-2xl flex items-center gap-2.5 animate-in fade-in duration-200">
          <span className="material-symbols-outlined text-base text-white">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6">

        {/* HERO / EXECUTIVE HEADER BAR */}
        <section
          className="rounded-2xl border border-slate-200 dark:border-[#282A3A] bg-white dark:bg-[#14151D] shadow-sm overflow-hidden"
          data-preserve-white="true"
        >
          <div className="h-1.5 w-full bg-[#0213B2]" />
          <div className="p-5 sm:p-6 lg:p-7 flex flex-col gap-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0213B2]/10 dark:bg-[#0213B2]/25 text-[#0213B2] dark:text-[#60A5FA] text-[10px] font-mono font-bold uppercase tracking-wider border border-[#0213B2]/20">
                    {workshopName}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${planBadge.cls}`}>
                    {planBadge.text}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] font-mono font-medium inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Telemetry
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC] tracking-tight">
                  Garage Operations Dashboard
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                  Monitor active workshop bays, ongoing 3D vehicle builds, fitment tolerances, and customer quotation pipelines in one place.
                </p>
              </div>

              {role === 'GARAGE_OWNER' && !showOnboarding && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('vt_onboarding_dismissed')
                    setShowOnboarding(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0213B2] dark:hover:text-[#60A5FA] border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2]/40 transition-colors self-start shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">checklist</span>
                  <span>Setup Guide</span>
                </button>
              )}
            </div>

            {/* Responsive Action Toolbar (never clips on any viewport) */}
            <div className="pt-4 border-t border-slate-100 dark:border-[#282A3A] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/quotation')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0213B2] hover:bg-[#0115BC] active:bg-[#06169B] text-white font-['Montserrat'] font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-base">assignment_add</span>
                <span>New Work Order</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/configurator')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-[#1B1D28] hover:bg-slate-100 dark:hover:bg-[#262938] text-[#0213B2] dark:text-[#60A5FA] border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] font-['Montserrat'] font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-base">view_in_ar</span>
                <span>3D Configurator</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/fitment')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-[#1B1D28] hover:bg-slate-100 dark:hover:bg-[#262938] text-slate-700 dark:text-slate-200 hover:text-[#0213B2] dark:hover:text-[#60A5FA] border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] font-['Montserrat'] font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-base">fact_check</span>
                <span>Fitment Check</span>
              </button>
              {role === 'GARAGE_OWNER' && (
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-[#1B1D28] hover:bg-slate-100 dark:hover:bg-[#262938] text-slate-700 dark:text-slate-200 hover:text-[#0213B2] dark:hover:text-[#60A5FA] border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] font-['Montserrat'] font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-base">domain</span>
                  <span>Workshop Profile</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => showToast('Exporting official garage P&L financial statement (.PDF)...')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-[#1B1D28] hover:bg-slate-100 dark:hover:bg-[#262938] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#282A3A] hover:border-slate-300 rounded-xl font-['Montserrat'] font-bold text-xs uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap sm:ml-auto"
              >
                <span className="material-symbols-outlined text-base">file_download</span>
                <span>Export P&amp;L</span>
              </button>
            </div>
          </div>
        </section>

        {/* ONBOARDING CHECKLIST FOR GARAGE OWNERS */}
        {role === 'GARAGE_OWNER' && showOnboarding && (
          <OnboardingChecklistCard
            garage={garage}
            subscription={activeSubscription}
            trialDaysRemaining={trialDaysRemaining}
            summary={summary}
            quotationsCount={quotationsCount}
            onDismiss={() => {
              localStorage.setItem('vt_onboarding_dismissed', '1')
              setShowOnboarding(false)
            }}
          />
        )}

        {/* 4 TELEMETRY METRIC CARDS */}
        <DashboardTelemetryMetrics metrics={metrics} formatVnd={formatVnd} />

        {/* WORKSHOP FLOOR STATUS (BAYS 01 - 04) */}
        <DashboardActiveBays onRefresh={fetchDashboardData} />

        {/* 2-COLUMN LOWER SECTION: FITMENT MATRIX & UPCOMING CONSULTATIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <DashboardFitmentMatrix />
          <DashboardConsultations onShowToast={showToast} />
        </div>

      </main>
    </div>
  )
}
