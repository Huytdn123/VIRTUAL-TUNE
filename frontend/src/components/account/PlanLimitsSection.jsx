import React, { useState, useEffect } from 'react'
import { subscriptionApi } from '../../services/api'
import { getEnglishApiError } from '../../utils/authErrorMessages'

function formatVnd(amount) {
  if (amount == null) return '0đ'
  return `${Number(amount).toLocaleString('vi-VN')}đ`
}

const STATUS_BADGES = {
  TRIAL: { label: '14-Day Free Trial', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  ACTIVE: { label: 'Active', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  EXPIRED: { label: 'Expired (Read-Only)', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  LOCKED: { label: 'Locked (Read-Only)', cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800' }
}

export default function PlanLimitsSection({ subscription, teamUsers, onShowToast }) {
  const [plans, setPlans] = useState([])
  const [summary, setSummary] = useState(null)
  const [billingCycle, setBillingCycle] = useState('MONTHLY')
  const [requestingPlan, setRequestingPlan] = useState(null)

  useEffect(() => {
    let active = true
    const loadData = async () => {
      try {
        const [planList, mySum] = await Promise.all([
          subscriptionApi.getPlans(),
          subscriptionApi.getMySummary()
        ])
        if (!active) return
        setPlans(Array.isArray(planList) ? planList : [])
        setSummary(mySum || null)
      } catch {
        // Fallback to AuthContext subscription snapshot
      }
    }
    void loadData()
    return () => {
      active = false
    }
  }, [])

  const sub = summary?.subscription || subscription || {}
  const effectiveStatus = sub.effectiveStatus || 'TRIAL'
  const badge = STATUS_BADGES[effectiveStatus] || STATUS_BADGES.TRIAL

  const activeCount = teamUsers.filter(
    (u) => u.role !== 'ADMIN' && u.role !== 'GARAGE_OWNER' && u.status === 'ACTIVE'
  ).length
  const pendingCount = teamUsers.filter(
    (u) =>
      u.role !== 'ADMIN' &&
      u.role !== 'GARAGE_OWNER' &&
      u.status === 'PENDING' &&
      !u.invitationExpired
  ).length
  const occupiedSeats = summary?.occupiedStaffSeats ?? activeCount + pendingCount
  const maxUsers = sub.maxUsers ?? null

  const handleUpgradeRequest = async (planCode) => {
    if (requestingPlan) return
    setRequestingPlan(planCode)
    try {
      await subscriptionApi.requestUpgrade({
        targetPlanCode: planCode,
        billingCycle
      })
      onShowToast(`Upgrade request to ${planCode} plan submitted. Platform admin will activate it shortly.`)
    } catch (err) {
      onShowToast(getEnglishApiError(err, 'Could not submit upgrade request.'), 'error')
    } finally {
      setRequestingPlan(null)
    }
  }

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
              Subscription Plan &amp; Workshop Limits
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
              Track your current entitlements and request a plan upgrade or renewal.
            </p>
          </div>
          <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border self-start ${badge.cls}`}>
            {badge.label}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Current Plan</div>
            <div className="text-lg font-extrabold text-[#0213B2] dark:text-[#60A5FA] mt-1">
              {sub.planName || 'Pro'} {effectiveStatus === 'TRIAL' ? '(Trial)' : ''}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
              Remaining: <strong>{sub.daysRemaining ?? 0} days</strong>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Staff Seats (ACTIVE + PENDING)</div>
            <div className="text-lg font-extrabold text-[#111827] dark:text-white mt-1">
              {maxUsers != null ? `${occupiedSeats} / ${maxUsers} seats` : `${occupiedSeats} seats (Unlimited)`}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
              {activeCount} active · {pendingCount} pending
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Service Bays Limit</div>
            <div className="text-lg font-extrabold text-[#111827] dark:text-white mt-1">
              {sub.maxBays != null ? `${sub.maxBays} bays` : 'Unlimited'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
            <div className="text-xs text-slate-500 dark:text-slate-300">Saved 3D Builds</div>
            <div className="text-lg font-extrabold text-[#111827] dark:text-white mt-1">
              {sub.maxBuilds != null
                ? `${summary?.savedBuildsCount ?? 0} / ${sub.maxBuilds}`
                : `${summary?.savedBuildsCount ?? 0} (Unlimited)`}
            </div>
          </div>
        </div>
      </div>

      <div
        className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Choose a Plan to Request Upgrade or Renewal
          </h3>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#1B1D28] p-1 border border-slate-200 dark:border-[#282A3A]">
            <button
              type="button"
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                billingCycle === 'MONTHLY'
                  ? 'bg-[#0213B2] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('ANNUAL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                billingCycle === 'ANNUAL'
                  ? 'bg-[#0213B2] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Annual (~17% off)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => {
            const isCurrentActive =
              effectiveStatus === 'ACTIVE' &&
              sub.planCode &&
              sub.planCode.toUpperCase() === p.code.toUpperCase()
            const price = billingCycle === 'ANNUAL' ? p.annualPriceVnd : p.monthlyPriceVnd
            const unit = billingCycle === 'ANNUAL' ? '/ year' : '/ month'

            return (
              <div
                key={p.code}
                className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 ${
                  p.code === 'PRO'
                    ? 'border-[#0213B2] dark:border-[#60A5FA] bg-[#EEF2FF]/40 dark:bg-[#161C3B]/40'
                    : 'border-slate-200 dark:border-[#282A3A] bg-slate-50/60 dark:bg-[#1B1D28]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold font-['Montserrat'] text-[#111827] dark:text-white">
                      {p.name}
                    </span>
                    {p.code === 'PRO' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0213B2] text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="text-xl font-extrabold text-[#111827] dark:text-white">
                    {formatVnd(price)}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-300">{unit}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                    <li>• Staff seats: <strong>{p.maxUsers ?? 'Unlimited'}</strong></li>
                    <li>• Service bays: <strong>{p.maxBays ?? 'Unlimited'}</strong></li>
                    <li>• Saved 3D builds: <strong>{p.maxBuilds ?? 'Unlimited'}</strong></li>
                    <li>• CRM: <strong>{p.crmLevel === 'FULL' ? 'Full' : 'Basic'}</strong></li>
                    <li>
                      • White-label:{' '}
                      <strong>
                        {p.hidePlatformBrand
                          ? 'Logo, color & hide VT brand'
                          : p.whiteLabelColor
                            ? 'Logo & primary color'
                            : 'Workshop logo'}
                      </strong>
                    </li>
                    <li>• 360° Video Export: <strong>{p.exportVideo360 ? 'Included' : 'No'}</strong></li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrentActive || requestingPlan === p.code}
                  onClick={() => void handleUpgradeRequest(p.code)}
                  className="w-full h-11 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCurrentActive
                    ? 'Current Plan'
                    : requestingPlan === p.code
                      ? 'Submitting...'
                      : 'Request Upgrade'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
