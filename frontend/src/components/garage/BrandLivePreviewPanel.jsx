import React, { useState } from 'react'
import { resolveGarageAssetUrl } from '../../services/api'
import { useTheme } from '../../contexts/ThemeContext'
import { getContrastTextColor, getReadableBrandText } from '../../theme/brandTheme'

function formatQuotaLabel(val) {
  return val == null ? 'Unlimited' : String(val)
}

/**
 * Right-hand column displaying live customer-facing White-Label preview
 * (Shared Build Link + Quotation Header) alongside live database workshop telemetry.
 */
export default function BrandLivePreviewPanel({
  form,
  profile,
  subscription,
  effectivePrimaryColor,
  effectiveHideBrand,
  onOpenUpgradeModal,
}) {
  const { isDark } = useTheme()
  const [previewMode, setPreviewMode] = useState('share')
  const [copiedReferral, setCopiedReferral] = useState(false)

  const displayName = (form.displayName || '').trim() || (form.garageName || '').trim() || 'Your Workshop Name'
  const logoSrc = resolveGarageAssetUrl(profile?.logoUrl)
  const servicesList = Array.isArray(form.services) ? form.services : []
  const buttonTextColor = getContrastTextColor(effectivePrimaryColor)
  const quoteAccentText = getReadableBrandText(effectivePrimaryColor, isDark)

  const handleCopyReferral = () => {
    if (!profile?.referralCode) return
    navigator.clipboard?.writeText(profile.referralCode)
    setCopiedReferral(true)
    setTimeout(() => setCopiedReferral(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Live White-Label Preview Card */}
      <section
        data-preserve-white="true"
        className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#1B1D28]">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
              Live Customer Preview
            </span>
            <h2 className="text-sm font-extrabold text-[#1E293B] dark:text-white">
              White-Label Brand Output
            </h2>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-slate-200/70 dark:bg-[#0B0C10] border border-slate-200 dark:border-[#282A3A]">
            <button
              type="button"
              onClick={() => setPreviewMode('share')}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                previewMode === 'share'
                  ? 'bg-white dark:bg-[#2563EB] text-[#1E293B] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Shared 3D Link
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('quote')}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                previewMode === 'quote'
                  ? 'bg-white dark:bg-[#2563EB] text-[#1E293B] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Quotation Header
            </button>
          </div>
        </div>

        <div className="p-5">
          {previewMode === 'share' ? (
            <div className="rounded-xl border border-slate-200 dark:border-[#282A3A] overflow-hidden bg-slate-950 text-white">
              <div
                className="h-1.5 w-full transition-colors"
                style={{ backgroundColor: effectivePrimaryColor }}
              />
              <div className="p-4 flex items-center justify-between gap-3 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={logoSrc}
                    crossOrigin="anonymous"
                    alt={`${displayName} preview`}
                    className="h-8 w-auto max-w-[120px] rounded-md object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">{displayName}</div>
                    <div className="text-[10px] font-mono text-slate-300 truncate">
                      {form.city || 'Showroom 3D Studio'}
                    </div>
                  </div>
                </div>
                {!effectiveHideBrand && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-white/10 text-slate-200 border border-white/15 shrink-0">
                    Powered by VIRTUAL TUNE
                  </span>
                )}
              </div>

              <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                  <span>Ferrari 458 Spider • VT-F458-99K</span>
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{ backgroundColor: effectivePrimaryColor, color: buttonTextColor }}
                  >
                    3D Verified
                  </span>
                </div>
                <div className="h-24 rounded-lg border border-white/10 bg-black/40 flex items-center justify-center relative overflow-hidden">
                  <span className="text-[11px] font-mono text-slate-400">
                    Interactive 3D Viewport &amp; Snapshot Stamp
                  </span>
                  <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-slate-900/85 border border-white/15 flex items-center gap-1.5">
                    <img src={logoSrc} crossOrigin="anonymous" alt="" className="w-3.5 h-3.5 rounded-xs object-cover" />
                    <span className="text-[9px] font-bold text-white">{displayName}</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  className="w-full py-2 rounded-lg text-xs font-bold cursor-default"
                  style={{ backgroundColor: effectivePrimaryColor, color: buttonTextColor }}
                >
                  Book Consultation with {displayName}
                </button>
              </div>
            </div>
          ) : (
            <div
              data-preserve-white="true"
              className="rounded-xl border border-slate-200 dark:border-[#282A3A] bg-white dark:bg-[#0B0C10] overflow-hidden"
            >
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: effectivePrimaryColor }}
              />
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 max-w-[110px] flex items-center justify-center shrink-0">
                      <img src={logoSrc} crossOrigin="anonymous" alt="" className="max-h-full max-w-full object-contain rounded-md" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold uppercase tracking-tight text-[#1E293B] dark:text-white truncate">
                        {displayName}
                      </div>
                      <div className="text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] truncate">
                        {[form.address, form.city].filter(Boolean).join(', ') || 'Workshop Address'}
                      </div>
                      <div className="text-[10px] font-mono text-[#475569] dark:text-[#94A3B8]">
                        {form.phone || '+84 ...'} {form.email ? `• ${form.email}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className="text-xs font-mono font-extrabold"
                      style={{ color: quoteAccentText }}
                    >
                      #VT-QTE-2026-104
                    </div>
                    {!effectiveHideBrand ? (
                      <div className="text-[9px] font-mono text-[#475569] dark:text-[#94A3B8] mt-0.5">
                        via VIRTUAL TUNE
                      </div>
                    ) : (
                      <div className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 font-bold">
                        White-Label Pure
                      </div>
                    )}
                  </div>
                </div>

                {servicesList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#282A3A]">
                    {servicesList.slice(0, 4).map((srv) => (
                      <span
                        key={srv}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-[#1B1D28] text-[#475569] dark:text-[#CBD5E1]"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <p className="mt-3 text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
            Changes shown above update live before saving. Save your profile to apply across 3D Studio, shared links, and customer quotes.
          </p>
        </div>
      </section>

      {/* Workshop Telemetry & Plan Quotas */}
      <section
        data-preserve-white="true"
        className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm p-5 space-y-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#282A3A]">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
              Subscription &amp; Telemetry
            </span>
            <h2 className="text-sm font-extrabold text-[#1E293B] dark:text-white">
              Workshop Operations Overview
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenUpgradeModal(null)}
            className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#2563EB]/10 dark:bg-[#2563EB]/25 text-[#2563EB] dark:text-[#93C5FD] hover:bg-[#2563EB]/20 transition-colors cursor-pointer"
          >
            Compare Plans
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] uppercase">Service Bays</div>
            <div className="text-lg font-extrabold mt-0.5">
              {profile?.activeBays ?? 0}/{profile?.totalBays ?? 0}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] uppercase">Fitment Rate</div>
            <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {profile?.fitmentAccuracyRate ?? '99.9'}%
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] uppercase">Rating</div>
            <div className="text-lg font-extrabold mt-0.5">{profile?.rating ?? '4.9'} / 5</div>
          </div>
        </div>

        {subscription && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">Current Tier</span>
              <span className="font-mono font-extrabold text-[#2563EB] dark:text-[#93C5FD]">
                {subscription.planName} ({subscription.effectiveStatus})
              </span>
            </div>
            <div className="flex items-center justify-between text-[#475569] dark:text-[#CBD5E1]">
              <span>Days Remaining</span>
              <strong className="text-[#1E293B] dark:text-white">{subscription.daysRemaining} days</strong>
            </div>
            <div className="flex items-center justify-between text-[#475569] dark:text-[#CBD5E1]">
              <span>Staff / Bays / Builds Quota</span>
              <strong className="text-[#1E293B] dark:text-white">
                {formatQuotaLabel(subscription.maxUsers)} / {formatQuotaLabel(subscription.maxBays)} / {formatQuotaLabel(subscription.maxBuilds)}
              </strong>
            </div>
            <div className="flex items-center justify-between text-[#475569] dark:text-[#CBD5E1]">
              <span>CRM Tier</span>
              <strong className="text-[#1E293B] dark:text-white">{subscription.crmLevel || 'BASIC'}</strong>
            </div>
          </div>
        )}

        {profile?.referralCode && (
          <div className="flex items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div>
              <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">
                Workshop Referral Code
              </div>
              <div className="text-sm font-mono font-extrabold text-[#1E293B] dark:text-white">
                {profile.referralCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#282A3A] bg-white dark:bg-[#14151D] text-xs font-bold hover:border-[#2563EB] transition-colors cursor-pointer"
            >
              {copiedReferral ? 'Copied' : 'Copy Code'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
