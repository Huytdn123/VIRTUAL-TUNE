import React, { useState } from 'react'
import { formatVnd, formatDateOnly, formatDateTime } from '../../services/adminService'

function KpiCard({ title, value, subtitle, icon, accentClass }) {
  return (
    <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-['Montserrat'] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1.5">
            {value}
          </div>
          {subtitle && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {subtitle}
            </div>
          )}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}>
          <span className="material-symbols-outlined text-xl">{icon}</span>
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboardTab({
  metrics,
  auditLogs,
  auditFilter,
  onAuditFilterChange,
  onQuickNavigateGarages,
  onRefresh
}) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setRefreshing(false)
    }
  }

  if (!metrics) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A]">
        Loading platform dashboard metrics...
      </div>
    )
  }

  const expiringGarages = metrics.expiringGarages || []
  const planBreakdown = metrics.planBreakdown || []

  return (
    <div className="space-y-6">
      {/* Top KPI Grid (ADM-07) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Garages"
          value={metrics.totalGarages}
          subtitle={`${metrics.activeGarages} paid · ${metrics.trialGarages} trial · ${metrics.lockedGarages} locked`}
          icon="store"
          accentClass="bg-[#EEF2FF] text-[#0213B2] dark:bg-[#161C3B] dark:text-[#60A5FA]"
        />
        <KpiCard
          title="Subscription MRR"
          value={formatVnd(metrics.estimatedMonthlyRevenueVnd)}
          subtitle={`Estimated ARR: ${formatVnd(metrics.estimatedAnnualRevenueVnd)}`}
          icon="payments"
          accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
        />
        <KpiCard
          title="Trial Conversion Rate"
          value={`${metrics.trialConversionRate ?? 0}%`}
          subtitle="Paid garages / total lifecycle garages"
          icon="trending_up"
          accentClass="bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
        />
        <KpiCard
          title="Renewal Attention"
          value={metrics.expiringSoonGarages + metrics.expiredGarages}
          subtitle={`${metrics.expiringSoonGarages} expiring (≤7d) · ${metrics.expiredGarages} expired`}
          icon="notification_important"
          accentClass="bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
        />
      </div>

      {/* Ecosystem & Plan Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Plan Breakdown */}
        <div className="lg:col-span-2 bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold font-['Montserrat'] text-slate-900 dark:text-white">
                Garage Distribution &amp; MRR by Plan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active paid vs trial subscriptions and monthly recurring revenue contribution
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-xs font-bold hover:border-[#0213B2] cursor-pointer"
            >
              <span className={`material-symbols-outlined text-sm ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
              <span>Refresh</span>
            </button>
          </div>

          <div className="space-y-3">
            {planBreakdown.map((item) => {
              const totalSubs = Math.max(1, metrics.totalGarages)
              const pct = Math.round(((item.activeCount + item.trialCount) / totalSubs) * 100)
              return (
                <div key={item.planCode} className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-100 dark:border-[#282A3A]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-[#161C3B] text-[#0213B2] dark:text-[#60A5FA]">
                        {item.planCode}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{item.planName}</span>
                      <span className="text-slate-400 font-mono">({formatVnd(item.monthlyPriceVnd)}/mo)</span>
                    </div>
                    <div className="font-mono text-[11px]">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{item.activeCount} active</span>
                      <span className="mx-1.5 text-slate-300">|</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold">{item.trialCount} trial</span>
                      <span className="mx-1.5 text-slate-300">|</span>
                      <span className="font-bold text-slate-900 dark:text-white">MRR: {formatVnd(item.mrrContributionVnd)}</span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#282A3A] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0213B2]"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Platform Resources Summary */}
        <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] p-5 shadow-xs">
          <h3 className="text-sm font-bold font-['Montserrat'] text-slate-900 dark:text-white mb-3">
            Platform Catalog &amp; Activity Scale
          </h3>
          <div className="space-y-2.5 text-xs">
            {[
              ['Vehicles (3D Ready)', `${metrics.carsReadyFor3d} / ${metrics.totalCars}`, 'directions_car'],
              ['Global Parts (3D Mesh)', `${metrics.partsWith3dModel} / ${metrics.totalParts}`, 'build'],
              ['Total User Accounts', metrics.totalUsers, 'group'],
              ['Saved 3D Builds', metrics.totalBuilds, 'view_in_ar'],
              ['Total Quotations', metrics.totalQuotations, 'request_quote'],
              ['Total Work Orders', metrics.totalWorkOrders, 'engineering']
            ].map(([label, val, icon]) => (
              <div key={label} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-100 dark:border-[#282A3A]">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="material-symbols-outlined text-base text-[#0213B2] dark:text-[#60A5FA]">{icon}</span>
                  <span>{label}</span>
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expiring / Attention Garages */}
      <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold font-['Montserrat'] text-slate-900 dark:text-white">
              Garages Expiring Soon, Expired, or Locked
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Workshops requiring subscription renewal, plan activation, or unlock action
            </p>
          </div>
          <button
            type="button"
            onClick={onQuickNavigateGarages}
            className="text-xs font-bold font-['Montserrat'] text-[#0213B2] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Manage in Garages &amp; Subscriptions →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#1B1D28] border-b border-slate-200 dark:border-[#282A3A] text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-4">Garage</th>
                <th className="py-2.5 px-4">Current Plan</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Expires On</th>
                <th className="py-2.5 px-4">Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A]">
              {expiringGarages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                    All garages are active with healthy subscription periods.
                  </td>
                </tr>
              ) : (
                expiringGarages.map((g) => (
                  <tr key={g.garageId}>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {g.garageName} <span className="font-mono text-[10px] text-slate-400">({g.garageCode})</span>
                    </td>
                    <td className="py-3 px-4 font-mono">{g.subscription?.planName || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        {g.status === 'LOCKED' ? 'LOCKED' : (g.subscription?.effectiveStatus || 'EXPIRED')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">{formatDateOnly(g.subscription?.endDate)}</td>
                    <td className="py-3 px-4 font-mono font-bold">
                      {g.subscription ? `${g.subscription.daysRemaining} day(s)` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Panel (ADM-08) */}
      <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold font-['Montserrat'] text-slate-900 dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-[#0213B2] dark:text-[#60A5FA]">history</span>
              <span>Platform Audit Log</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Change history for global catalog, subscription plans, garage activations, and lock events (ADM-08)
            </p>
          </div>

          <select
            value={auditFilter}
            onChange={(e) => onAuditFilterChange(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-xs font-semibold"
          >
            <option value="">All Entity Types</option>
            <option value="GARAGE">Garage (GARAGE)</option>
            <option value="SUBSCRIPTION">Subscription (SUBSCRIPTION)</option>
            <option value="PLAN">Plan (PLAN)</option>
            <option value="CAR">Vehicle (CAR)</option>
            <option value="PART">Part (PART)</option>
          </select>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 dark:bg-[#1B1D28] border-b border-slate-200 dark:border-[#282A3A] text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Entity / Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No audit log entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.auditId} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-200">
                      {log.actorUsername || 'system'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EEF2FF] dark:bg-[#161C3B] text-[#0213B2] dark:text-[#60A5FA] mr-1.5">
                        {log.entityType}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {log.entityName || `#${log.entityId}`}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
