import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import PlanComparisonGrid from '../subscription/PlanComparisonGrid'

/**
 * Subscription plan comparison & upgrade modal.
 * Thin wrapper around the shared PlanComparisonGrid component.
 */
export default function PlanUpgradeModal({
  isOpen,
  onClose,
  plans = [],
  currentPlanCode = 'STARTER',
  highlightFeature = null,
}) {
  const { role, subscription } = useAuth()

  if (!isOpen) return null

  const normalizedCurrent = (currentPlanCode || 'STARTER').toUpperCase()
  const effectiveStatus = (subscription?.effectiveStatus || 'ACTIVE').toUpperCase()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-upgrade-title"
    >
      <div
        data-preserve-white="true"
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-2xl p-6 sm:p-8 text-[#1E293B] dark:text-[#F8FAFC]"
      >
        <div className="flex items-start justify-between gap-4 pb-5 mb-5 border-b border-slate-200 dark:border-[#282A3A]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2563EB]/10 dark:bg-[#2563EB]/25 text-[#2563EB] dark:text-[#93C5FD] font-mono text-[11px] font-bold uppercase tracking-wider">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8L12 3z" />
              </svg>
              <span>Subscription Tiers &amp; White-Label Capabilities</span>
            </span>
            <h2 id="plan-upgrade-title" className="mt-2 text-xl sm:text-2xl font-extrabold tracking-tight">
              {normalizedCurrent === 'BUSINESS' && !highlightFeature
                ? 'Workshop Plan & White-Label Tiers'
                : 'Upgrade Your Workshop Brand Tier'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
              {highlightFeature === 'color'
                ? 'Custom brand primary color unlocks on Pro & Business plans.'
                : highlightFeature === 'hideBrand'
                ? 'Removing VIRTUAL TUNE platform attribution is exclusive to the Business plan.'
                : normalizedCurrent === 'BUSINESS'
                ? 'Your workshop is already on the highest Business plan with all white-label capabilities unlocked.'
                : 'Compare tier quotas and white-label controls for your workshop.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border border-slate-200 dark:border-[#282A3A] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1B1D28] transition-colors cursor-pointer"
            aria-label="Close upgrade modal"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <PlanComparisonGrid
          plans={plans}
          currentPlanCode={normalizedCurrent}
          effectiveStatus={effectiveStatus}
          highlightFeature={highlightFeature}
          canRequestUpgrade={role === 'GARAGE_OWNER'}
          compact={true}
        />

        <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            <strong className="text-[#1E293B] dark:text-white block">Manual Plan Activation (B2B SaaS Onboarding)</strong>
            <span>Online payment is handled directly by your VIRTUAL TUNE account manager. Contact Platform Admin with your Workshop Code to activate Pro or Business immediately.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/account?tab=plan"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] text-xs font-bold uppercase tracking-wider hover:border-[#0213B2] transition-colors"
            >
              Manage Plan
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
