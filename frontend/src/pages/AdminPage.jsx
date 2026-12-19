import React, { useState, useEffect, useCallback } from 'react'
import { adminService } from '../services/adminService'
import AdminGaragesTab from '../components/admin/AdminGaragesTab'
import AdminPlansTab from '../components/admin/AdminPlansTab'
import AdminCarsTab from '../components/admin/AdminCarsTab'
import AdminPartsTab from '../components/admin/AdminPartsTab'
import AdminDashboardTab from '../components/admin/AdminDashboardTab'

const ADMIN_TABS = [
  { id: 'garages', label: 'Garages & Subscriptions', icon: 'store' },
  { id: 'plans', label: 'Subscription Plans', icon: 'workspace_premium' },
  { id: 'cars', label: 'Vehicle Catalog', icon: 'directions_car' },
  { id: 'parts', label: 'Parts Catalog', icon: 'build_circle' },
  { id: 'dashboard', label: 'Platform Dashboard', icon: 'monitoring' }
]

/**
 * AdminPage - Platform Administration Console (ADMIN role only)
 * Covers ADM-01..ADM-08: Garages & Subscriptions, Plans, Global Cars, Global Parts, Platform Metrics & Audit Logs.
 */
export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('garages')
  const [garages, setGarages] = useState([])
  const [plans, setPlans] = useState([])
  const [cars, setCars] = useState([])
  const [parts, setParts] = useState([])
  const [metrics, setMetrics] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [auditFilter, setAuditFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }, [])

  const fetchAllData = useCallback(async (selectedAuditFilter = auditFilter) => {
    setLoading(true)
    setError(null)
    try {
      const [garagesRes, plansRes, carsRes, partsRes, metricsRes, logsRes] = await Promise.all([
        adminService.getGarages(),
        adminService.getPlans(),
        adminService.getCars(),
        adminService.getParts(),
        adminService.getMetrics(),
        adminService.getAuditLogs(selectedAuditFilter)
      ])
      setGarages(garagesRes)
      setPlans(plansRes)
      setCars(carsRes)
      setParts(partsRes)
      setMetrics(metricsRes)
      setAuditLogs(logsRes)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load platform administration data.')
    } finally {
      setLoading(false)
    }
  }, [auditFilter])

  useEffect(() => {
    void fetchAllData()
  }, [fetchAllData])

  const handleAuditFilterChange = async (nextType) => {
    setAuditFilter(nextType)
    try {
      const logs = await adminService.getAuditLogs(nextType)
      setAuditLogs(logs)
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to filter audit logs', 'error')
    }
  }

  return (
    <div className="bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC] min-h-[calc(100vh-64px)] flex flex-col font-['Inter',sans-serif] transition-colors duration-200">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 border border-white/20 text-white text-xs font-['Montserrat'] font-bold rounded-xl shadow-2xl flex items-center gap-2.5 animate-in fade-in duration-200 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#0213B2]'
          }`}
        >
          <span className="material-symbols-outlined text-base text-white">
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1700px] w-full mx-auto space-y-5">
        {/* Hero Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-5 sm:p-6 bg-gradient-to-r from-[#E8EDFF] via-[#EEF2FF] to-[#D7E1FF] dark:from-[#121833] dark:via-[#14151D] dark:to-[#0B0C10] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-xs">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-[#1B1D28] text-[#0213B2] dark:text-[#60A5FA] text-[10px] font-mono font-bold uppercase tracking-wider border border-slate-200 dark:border-[#282A3A]">
                PLATFORM ADMIN CONSOLE
              </span>
              <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                Multi-Tenant SaaS · Subscriptions · Global 3D Catalog
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC] tracking-tight">
              VIRTUAL TUNE Platform Admin
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
              Manage partner garages, activate &amp; renew subscriptions, configure SaaS tiers, maintain the global Vehicle &amp; Parts 3D catalog, and monitor platform KPIs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-xs">
              <span className="text-slate-500 dark:text-slate-400">Garages: </span>
              <strong className="font-mono text-[#0213B2] dark:text-[#60A5FA]">{garages.length}</strong>
              <span className="mx-2 text-slate-300">|</span>
              <span className="text-slate-500 dark:text-slate-400">Vehicles: </span>
              <strong className="font-mono text-[#0213B2] dark:text-[#60A5FA]">{cars.length}</strong>
              <span className="mx-2 text-slate-300">|</span>
              <span className="text-slate-500 dark:text-slate-400">Parts: </span>
              <strong className="font-mono text-[#0213B2] dark:text-[#60A5FA]">{parts.length}</strong>
            </div>

            <button
              type="button"
              onClick={() => fetchAllData()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-base ${loading ? 'animate-spin' : ''}`}>refresh</span>
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-['Montserrat'] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0213B2] text-white border-[#0213B2] shadow-md shadow-[#0213B2]/20'
                    : 'bg-white dark:bg-[#14151D] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] hover:text-[#0213B2]'
                }`}
              >
                <span className="material-symbols-outlined text-base">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base">error</span>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchAllData()}
              className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Active Tab Content */}
        {loading && garages.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] text-xs text-slate-500">
            Loading platform administration data...
          </div>
        ) : (
          <>
            {activeTab === 'garages' && (
              <AdminGaragesTab
                garages={garages}
                plans={plans}
                onRefresh={() => fetchAllData()}
                onToast={showToast}
              />
            )}
            {activeTab === 'plans' && (
              <AdminPlansTab
                plans={plans}
                onRefresh={() => fetchAllData()}
                onToast={showToast}
              />
            )}
            {activeTab === 'cars' && (
              <AdminCarsTab
                cars={cars}
                onRefresh={() => fetchAllData()}
                onToast={showToast}
              />
            )}
            {activeTab === 'parts' && (
              <AdminPartsTab
                parts={parts}
                cars={cars}
                onRefresh={() => fetchAllData()}
                onToast={showToast}
              />
            )}
            {activeTab === 'dashboard' && (
              <AdminDashboardTab
                metrics={metrics}
                auditLogs={auditLogs}
                auditFilter={auditFilter}
                onAuditFilterChange={handleAuditFilterChange}
                onQuickNavigateGarages={() => setActiveTab('garages')}
                onRefresh={() => fetchAllData()}
              />
            )}
          </>
        )}
      </main>
    </div>
  )
}
