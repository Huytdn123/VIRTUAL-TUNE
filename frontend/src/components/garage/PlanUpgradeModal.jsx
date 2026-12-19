import React from 'react'

function formatVndPrice(amount) {
  if (amount == null) return 'Custom'
  return `${Number(amount).toLocaleString('vi-VN')} VND`
}

function formatQuota(value) {
  return value == null ? 'Unlimited' : value
}

/**
 * Subscription plan comparison & upgrade guide modal (compliant with ADM-03).
 */
export default function PlanUpgradeModal({
  isOpen,
  onClose,
  plans = [],
  currentPlanCode = 'STARTER',
  highlightFeature = null,
}) {
  if (!isOpen) return null

  const normalizedCurrent = (currentPlanCode || 'STARTER').toUpperCase()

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
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#282A3A]">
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          {plans.map((plan) => {
            const code = (plan.code || '').toUpperCase()
            const isCurrent = code === normalizedCurrent
            const recommendedCode =
              normalizedCurrent === 'BUSINESS'
                ? null
                : normalizedCurrent === 'PRO'
                ? 'BUSINESS'
                : highlightFeature === 'hideBrand'
                ? 'BUSINESS'
                : 'PRO'
            const isRecommended = Boolean(recommendedCode && code === recommendedCode)

            return (
              <div
                key={plan.code}
                data-preserve-white="true"
                className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                  isRecommended
                    ? 'border-2 border-[#2563EB] bg-blue-50/40 dark:bg-[#17203A] shadow-md'
                    : isCurrent
                    ? 'border-emerald-500/60 bg-emerald-50/30 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-[#282A3A] bg-white dark:bg-[#1B1D28]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold uppercase tracking-tight">{plan.name}</h3>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                        Current Plan
                      </span>
                    )}
                    {!isCurrent && isRecommended && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#2563EB] text-white">
                        Recommended
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="text-2xl font-extrabold text-[#1E293B] dark:text-white">
                      {formatVndPrice(plan.monthlyPriceVnd)}
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]"> /mo</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] mt-0.5">
                      Annual: {formatVndPrice(plan.annualPriceVnd)} /yr
                    </div>
                  </div>

                  <ul className="mt-4 pt-4 border-t border-slate-200 dark:border-[#282A3A] space-y-2 text-xs">
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-[#475569] dark:text-[#CBD5E1]">Staff Accounts</span>
                      <strong className="shrink-0">{formatQuota(plan.maxUsers)}</strong>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-[#475569] dark:text-[#CBD5E1]">Service Bays</span>
                      <strong className="shrink-0">{formatQuota(plan.maxBays)}</strong>
                    </li>
                    <li className="flex items-center justify-between gap-3">
                      <span className="text-[#475569] dark:text-[#CBD5E1]">Saved 3D Builds</span>
                      <strong className="shrink-0">{formatQuota(plan.maxBuilds)}</strong>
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
              </div>
            )
          })}
        </div>

        <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            <strong className="text-[#1E293B] dark:text-white block">Manual Plan Activation (B2B SaaS Onboarding)</strong>
            <span>Online payment is handled directly by your VIRTUAL TUNE account manager. Contact Platform Admin with your Workshop Code to activate Pro or Business immediately.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  )
}
