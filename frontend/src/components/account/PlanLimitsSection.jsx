import React, { useState, useEffect } from 'react'
import { subscriptionApi } from '../../services/api'
import PlanComparisonGrid from '../subscription/PlanComparisonGrid'

const STATUS_BADGES = {
  TRIAL: { label: '14-Day Free Trial', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  ACTIVE: { label: 'Active', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  EXPIRED: { label: 'Expired (Read-Only)', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  LOCKED: { label: 'Locked (Read-Only)', cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800' }
}

export default function PlanLimitsSection({ subscription, teamUsers, onShowToast }) {
  const [plans, setPlans] = useState([])
  const [summary, setSummary] = useState(null)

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

  return (
    <div className="space-y-6">
      <div className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-5">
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

      <div className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-5">
        <div>
          <h3 className="text-base font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Compare Plans &amp; Request Upgrade
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
            Online payment is handled directly by your VIRTUAL TUNE account manager after submitting an upgrade request.
          </p>
        </div>

        <PlanComparisonGrid
          plans={plans}
          currentPlanCode={sub.planCode || 'STARTER'}
          effectiveStatus={effectiveStatus}
          canRequestUpgrade={true}
          onNotify={onShowToast}
        />
      </div>
    </div>
  )
}
