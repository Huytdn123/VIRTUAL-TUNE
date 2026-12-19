import React, { useState } from 'react'
import { subscriptionApi } from '../../services/api'
import { getEnglishApiError } from '../../utils/authErrorMessages'

const PLAN_RANK = { STARTER: 1, PRO: 2, BUSINESS: 3 }

function formatVndPrice(amount) {
  if (amount == null) return 'Custom'
  return `${Number(amount).toLocaleString('vi-VN')} VND`
}

function formatQuota(value) {
  return value == null ? 'Unlimited' : value
}

/**
 * Shared 3-tier Subscription Plan Comparison & Upgrade Grid.
 * Used by both /account?tab=plan (PlanLimitsSection) and /profile modal (PlanUpgradeModal).
 */
export default function PlanComparisonGrid({
  plans = [],
  currentPlanCode = 'STARTER',
  effectiveStatus = 'ACTIVE',
  highlightFeature = null,
  canRequestUpgrade = true,
  onNotify = null,
  compact = false,
}) {
  const [billingCycle, setBillingCycle] = useState('MONTHLY')
  const [requestingPlan, setRequestingPlan] = useState(null)
  const [localFeedback, setLocalFeedback] = useState(null)

  const normalizedCurrent = (currentPlanCode || 'STARTER').toUpperCase()
  const currentRank = PLAN_RANK[normalizedCurrent] ?? 1
  const isCurrentStatusActive = effectiveStatus === 'ACTIVE' || !effectiveStatus

  const handleRequestUpgrade = async (planCode) => {
    if (!canRequestUpgrade || requestingPlan) return
    setRequestingPlan(planCode)
    setLocalFeedback(null)
    try {
      await subscriptionApi.requestUpgrade({ targetPlanCode: planCode, billingCycle })
      const msg = `Upgrade request to ${planCode} (${billingCycle === 'ANNUAL' ? 'Annual' : 'Monthly'}) submitted. Platform Admin will activate it shortly.`
      if (onNotify) {
        onNotify(msg, 'success')
      } else {
        setLocalFeedback({ type: 'success', text: msg })
      }
    } catch (err) {
      const msg = getEnglishApiError(err, 'Could not submit upgrade request. Please try again.')
      if (onNotify) {
        onNotify(msg, 'error')
      } else {
        setLocalFeedback({ type: 'error', text: msg })
      }
    } finally {
      setRequestingPlan(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#1B1D28] p-1 border border-slate-200 dark:border-[#282A3A] self-start">
          <button
            type="button"
            onClick={() => setBillingCycle('MONTHLY')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              billingCycle === 'MONTHLY'
                ? 'bg-[#0213B2] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('ANNUAL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              billingCycle === 'ANNUAL'
                ? 'bg-[#0213B2] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Annual (~17% off)
          </button>
        </div>

        {!onNotify && localFeedback && (
          <div
            role="status"
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              localFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
            }`}
          >
            {localFeedback.text}
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-3 ${compact ? 'gap-4' : 'gap-5'}`}>
        {plans.map((plan) => {
          const code = (plan.code || '').toUpperCase()
          const isCurrent = code === normalizedCurrent && (isCurrentStatusActive || effectiveStatus === 'TRIAL')
          const isCurrentPaid = code === normalizedCurrent && isCurrentStatusActive
          const isHigher = (PLAN_RANK[code] ?? 0) > currentRank
          const recommendedCode =
            normalizedCurrent === 'BUSINESS'
              ? null
              : normalizedCurrent === 'PRO'
              ? 'BUSINESS'
              : highlightFeature === 'hideBrand'
              ? 'BUSINESS'
              : 'PRO'
          const isRecommended = Boolean(recommendedCode && code === recommendedCode)
          const displayPrice = billingCycle === 'ANNUAL' ? plan.annualPriceVnd : plan.monthlyPriceVnd
          const priceUnit = billingCycle === 'ANNUAL' ? '/yr' : '/mo'

          return (
            <div
              key={plan.code}
              data-preserve-white="true"
              className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                isCurrent
                  ? 'border-emerald-500/60 bg-emerald-50/30 dark:bg-emerald-950/20'
                  : isRecommended
                  ? 'border-2 border-[#0213B2] dark:border-[#60A5FA] bg-[#EEF2FF]/40 dark:bg-[#161C3B]/40 shadow-md'
                  : 'border-slate-200 dark:border-[#282A3A] bg-white dark:bg-[#1B1D28]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold font-['Montserrat'] uppercase tracking-tight text-[#111827] dark:text-white">
                    {plan.name}
                  </h3>
                  {isCurrent && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 shrink-0">
                      {effectiveStatus === 'TRIAL' ? 'Current Trial' : 'Current Plan'}
                    </span>
                  )}
                  {!isCurrent && isRecommended && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#0213B2] text-white shrink-0">
                      Recommended
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <div className="text-2xl font-extrabold text-[#1E293B] dark:text-white">
                    {formatVndPrice(displayPrice)}
                    <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]"> {priceUnit}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] mt-0.5">
                    {billingCycle === 'ANNUAL'
                      ? `Monthly: ${formatVndPrice(plan.monthlyPriceVnd)} /mo`
                      : `Annual: ${formatVndPrice(plan.annualPriceVnd)} /yr`}
                  </div>
                </div>

                <ul className="mt-4 pt-4 border-t border-slate-200 dark:border-[#282A3A] space-y-2 text-xs">
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Staff Accounts</span>
                    <strong className="shrink-0 text-[#111827] dark:text-white">{formatQuota(plan.maxUsers)}</strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Service Bays</span>
                    <strong className="shrink-0 text-[#111827] dark:text-white">{formatQuota(plan.maxBays)}</strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Saved 3D Builds</span>
                    <strong className="shrink-0 text-[#111827] dark:text-white">{formatQuota(plan.maxBuilds)}</strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">CRM Level</span>
                    <strong className="shrink-0 text-[#111827] dark:text-white">
                      {plan.crmLevel === 'FULL' ? 'Full' : 'Basic'}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Workshop Logo</span>
                    <strong className={`shrink-0 ${plan.whiteLabelLogo ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                      {plan.whiteLabelLogo ? 'Included' : 'Locked'}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Primary Brand Color</span>
                    <strong className={`shrink-0 ${plan.whiteLabelColor ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {plan.whiteLabelColor ? 'Included' : 'Locked'}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Hide VIRTUAL TUNE Branding</span>
                    <strong className={`shrink-0 ${plan.hidePlatformBrand ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {plan.hidePlatformBrand ? 'Included' : 'Locked'}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">360° Spin Export</span>
                    <strong className={`shrink-0 ${plan.exportVideo360 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                      {plan.exportVideo360 ? 'Included' : 'Not Included'}
                    </strong>
                  </li>
                </ul>
              </div>

              {canRequestUpgrade && (
                <button
                  type="button"
                  disabled={isCurrentPaid || (!isHigher && effectiveStatus !== 'TRIAL') || requestingPlan === plan.code}
                  onClick={() => void handleRequestUpgrade(plan.code)}
                  className={`mt-5 w-full h-10 rounded-xl text-xs font-bold font-['Montserrat'] uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                    isCurrentPaid
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      : isHigher || (isCurrent && effectiveStatus === 'TRIAL')
                      ? 'bg-[#0213B2] hover:bg-[#0115BC] text-white'
                      : 'bg-slate-100 dark:bg-[#252838] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isCurrentPaid
                    ? 'Current Plan'
                    : isCurrent && effectiveStatus === 'TRIAL'
                    ? 'Activate Full Plan'
                    : !isHigher
                    ? 'Lower Tier'
                    : requestingPlan === plan.code
                    ? 'Submitting...'
                    : 'Request Upgrade'}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
