import React, { useState, useMemo } from 'react'
import { adminService, formatVnd, formatDateOnly } from '../../services/adminService'

const INITIAL_GARAGE_FORM = {
  garageCode: '',
  garageName: '',
  displayName: '',
  address: '',
  city: 'Hanoi',
  phone: '',
  email: '',
  totalBays: 4,
  activeBays: 0,
  primaryColor: '#0213B2',
  logoUrl: '',
  initialPlanCode: 'TRIAL',
  initialBillingCycle: 'MONTHLY'
}

function getEffectiveBadge(garage) {
  if (garage.status === 'LOCKED' || garage.subscription?.effectiveStatus === 'LOCKED') {
    return { label: 'Locked', cls: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-900/50' }
  }
  const eff = garage.subscription?.effectiveStatus
  if (eff === 'ACTIVE') {
    return { label: 'Active', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50' }
  }
  if (eff === 'TRIAL') {
    return { label: '14-Day Trial', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900/50' }
  }
  return { label: 'Expired (Read-Only)', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900/50' }
}

export default function AdminGaragesTab({ garages, plans, onRefresh, onToast }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Create / Edit Garage Modal
  const [garageModalOpen, setGarageModalOpen] = useState(false)
  const [editingGarage, setEditingGarage] = useState(null)
  const [garageForm, setGarageForm] = useState(INITIAL_GARAGE_FORM)
  const [garageFormError, setGarageFormError] = useState(null)
  const [savingGarage, setSavingGarage] = useState(false)

  // Activate / Renew Plan Modal
  const [activateTarget, setActivateTarget] = useState(null)
  const [activateForm, setActivateForm] = useState({
    planCode: 'PRO',
    billingCycle: 'MONTHLY',
    durationMonths: 1,
    extendExisting: true
  })
  const [activating, setActivating] = useState(false)
  const [actionBusyId, setActionBusyId] = useState(null)

  const filteredGarages = useMemo(() => {
    const q = search.trim().toLowerCase()
    return garages.filter((g) => {
      const matchesSearch = !q || [g.garageName, g.garageCode, g.city, g.phone, g.email]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))

      if (!matchesSearch) return false
      if (statusFilter === 'ALL') return true

      const eff = g.status === 'LOCKED' ? 'LOCKED' : (g.subscription?.effectiveStatus || 'EXPIRED')
      if (statusFilter === 'EXPIRING_SOON') {
        return (eff === 'ACTIVE' || eff === 'TRIAL') && (g.subscription?.daysRemaining ?? 999) <= 7
      }
      return eff === statusFilter
    })
  }, [garages, search, statusFilter])

  const openCreateModal = () => {
    setEditingGarage(null)
    setGarageForm(INITIAL_GARAGE_FORM)
    setGarageFormError(null)
    setGarageModalOpen(true)
  }

  const openEditModal = (g) => {
    setEditingGarage(g)
    setGarageForm({
      garageCode: g.garageCode || '',
      garageName: g.garageName || '',
      displayName: g.displayName || g.garageName || '',
      address: g.address || '',
      city: g.city || 'Hanoi',
      phone: g.phone || '',
      email: g.email || '',
      totalBays: g.totalBays ?? 4,
      activeBays: g.activeBays ?? 0,
      primaryColor: g.primaryColor || '#0213B2',
      logoUrl: g.logoUrl || '',
      initialPlanCode: 'TRIAL',
      initialBillingCycle: 'MONTHLY'
    })
    setGarageFormError(null)
    setGarageModalOpen(true)
  }

  const handleSaveGarage = async (e) => {
    e.preventDefault()
    if (!garageForm.garageName.trim() || !garageForm.address.trim() || !garageForm.phone.trim()) {
      setGarageFormError('Please enter Garage Name, Address, and Phone Number.')
      return
    }
    setSavingGarage(true)
    setGarageFormError(null)
    try {
      const payload = {
        ...garageForm,
        totalBays: Number(garageForm.totalBays) || 4,
        activeBays: Number(garageForm.activeBays) || 0
      }
      if (editingGarage) {
        await adminService.updateGarage(editingGarage.garageId, payload)
        onToast(`Updated garage "${garageForm.garageName}"`)
      } else {
        await adminService.createGarage(payload)
        onToast(`Created new garage "${garageForm.garageName}"`)
      }
      setGarageModalOpen(false)
      await onRefresh()
    } catch (err) {
      setGarageFormError(err.response?.data?.message || 'Unable to save garage information.')
    } finally {
      setSavingGarage(false)
    }
  }

  const openActivateModal = (g) => {
    const defaultPlan = g.subscription?.planCode || plans[1]?.code || plans[0]?.code || 'PRO'
    const defaultCycle = g.subscription?.billingCycle || 'MONTHLY'
    setActivateTarget(g)
    setActivateForm({
      planCode: defaultPlan,
      billingCycle: defaultCycle,
      durationMonths: defaultCycle === 'ANNUAL' ? 12 : 1,
      extendExisting: true
    })
  }

  const handleCycleChange = (cycle) => {
    setActivateForm((prev) => ({
      ...prev,
      billingCycle: cycle,
      durationMonths: cycle === 'ANNUAL' ? 12 : 1
    }))
  }

  const handleActivateSubmit = async (e) => {
    e.preventDefault()
    if (!activateTarget) return
    setActivating(true)
    try {
      await adminService.activateSubscription(activateTarget.garageId, {
        planCode: activateForm.planCode,
        billingCycle: activateForm.billingCycle,
        durationMonths: Number(activateForm.durationMonths) || 1,
        extendExisting: Boolean(activateForm.extendExisting)
      })
      onToast(`Activated ${activateForm.planCode} plan for "${activateTarget.garageName}"`)
      setActivateTarget(null)
      await onRefresh()
    } catch (err) {
      onToast(err.response?.data?.message || 'Failed to activate subscription plan', 'error')
    } finally {
      setActivating(false)
    }
  }

  const handleToggleLock = async (g) => {
    const isLocked = g.status === 'LOCKED'
    setActionBusyId(g.garageId)
    try {
      if (isLocked) {
        await adminService.unlockGarage(g.garageId)
        onToast(`Unlocked garage "${g.garageName}"`)
      } else {
        await adminService.lockGarage(g.garageId)
        onToast(`Locked garage "${g.garageName}" (switched to read-only mode)`)
      }
      await onRefresh()
    } catch (err) {
      onToast(err.response?.data?.message || 'Unable to change garage lock status', 'error')
    } finally {
      setActionBusyId(null)
    }
  }

  const handleDeleteGarage = async (g) => {
    if (!window.confirm(`Confirm deleting garage "${g.garageName}" (${g.garageCode})? Only garages without staff, builds, or quotations can be deleted.`)) {
      return
    }
    setActionBusyId(g.garageId)
    try {
      await adminService.deleteGarage(g.garageId)
      onToast(`Deleted garage "${g.garageName}"`)
      await onRefresh()
    } catch (err) {
      onToast(err.response?.data?.message || 'Cannot delete garage with existing operational data', 'error')
    } finally {
      setActionBusyId(null)
    }
  }

  const selectedPlanObj = plans.find((p) => p.code === activateForm.planCode)
  const estimatedPaymentVnd = useMemo(() => {
    if (!selectedPlanObj) return 0
    const months = Number(activateForm.durationMonths) || 1
    if (activateForm.billingCycle === 'ANNUAL') {
      const years = months / 12
      return Math.round((selectedPlanObj.annualPriceVnd || 0) * years)
    }
    return (selectedPlanObj.monthlyPriceVnd || 0) * months
  }, [selectedPlanObj, activateForm.billingCycle, activateForm.durationMonths])

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#14151D] p-4 rounded-2xl border border-slate-200 dark:border-[#282A3A]">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-base">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search garage name, code, city, phone..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-slate-800 dark:text-slate-100 font-semibold focus:outline-none focus:border-[#0213B2]"
          >
            <option value="ALL">All Statuses ({garages.length})</option>
            <option value="ACTIVE">Active (Paid)</option>
            <option value="TRIAL">14-Day Trial</option>
            <option value="EXPIRING_SOON">Expiring Soon (≤ 7 days)</option>
            <option value="EXPIRED">Expired</option>
            <option value="LOCKED">Locked</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-base">add_business</span>
          <span>Add New Garage</span>
        </button>
      </div>

      {/* Garages Table */}
      <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-[11px] font-['Montserrat'] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Garage / Contact</th>
                <th className="py-3 px-4">Subscription Plan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Expiration Date</th>
                <th className="py-3 px-4 text-center">Staff</th>
                <th className="py-3 px-4 text-center">Operations</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A] text-xs">
              {filteredGarages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No garages match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredGarages.map((g) => {
                  const badge = getEffectiveBadge(g)
                  const sub = g.subscription
                  const maxUsers = sub?.maxUsers
                  const isLocked = g.status === 'LOCKED'
                  const busy = actionBusyId === g.garageId
                  return (
                    <tr key={g.garageId} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{g.garageName}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1B1D28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#282A3A]">
                            {g.garageCode}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {g.city} · {g.phone}{g.email ? ` · ${g.email}` : ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {sub ? (
                          <div>
                            <span className="font-bold font-['Montserrat'] text-[#0213B2] dark:text-[#60A5FA]">
                              {sub.planName || sub.planCode}
                            </span>
                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                              Cycle: {sub.billingCycle === 'ANNUAL' ? 'Annual' : 'Monthly'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No plan assigned</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                          {badge.label}
                        </span>
                        {sub && !isLocked && sub.effectiveStatus !== 'EXPIRED' && (
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                            {sub.daysRemaining} day(s) left
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {formatDateOnly(sub?.endDate)}
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono">
                        <span className="font-bold text-slate-900 dark:text-white">{g.staffCount}</span>
                        <span className="text-slate-400"> / {maxUsers == null ? '∞' : maxUsers}</span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                          {g.buildsCount} builds · {g.quotationsCount} quotes · {g.workOrdersCount} WO
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openActivateModal(g)}
                            disabled={busy}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0213B2] hover:bg-[#0115BC] text-white text-[11px] font-bold font-['Montserrat'] cursor-pointer transition-colors disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-sm">bolt</span>
                            <span>Activate Plan</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleLock(g)}
                            disabled={busy}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors disabled:opacity-50 ${
                              isLocked
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900'
                                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900'
                            }`}
                          >
                            <span className="material-symbols-outlined text-sm">{isLocked ? 'lock_open' : 'lock'}</span>
                            <span>{isLocked ? 'Unlock' : 'Lock'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(g)}
                            disabled={busy}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-slate-600 dark:text-slate-300 hover:border-[#0213B2] hover:text-[#0213B2] cursor-pointer"
                            title="Edit garage"
                          >
                            <span className="material-symbols-outlined text-base">edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteGarage(g)}
                            disabled={busy}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                            title="Delete garage"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Garage Modal */}
      {garageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between bg-[#0213B2] text-white">
              <h3 className="text-sm font-bold font-['Montserrat']">
                {editingGarage ? `Edit Garage: ${editingGarage.garageName}` : 'Register New Platform Garage'}
              </h3>
              <button type="button" onClick={() => setGarageModalOpen(false)} className="p-1 rounded hover:bg-white/15 cursor-pointer">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveGarage} className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto text-xs">
              {garageFormError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-300 font-medium">
                  {garageFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Garage Name *</label>
                  <input
                    type="text"
                    required
                    value={garageForm.garageName}
                    onChange={(e) => setGarageForm({ ...garageForm, garageName: e.target.value })}
                    placeholder="e.g. Hanoi Performance Lab"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Garage Code (auto if blank)</label>
                  <input
                    type="text"
                    value={garageForm.garageCode}
                    onChange={(e) => setGarageForm({ ...garageForm, garageCode: e.target.value })}
                    placeholder="e.g. GARAGE-HN-02"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Phone *</label>
                  <input
                    type="text"
                    required
                    value={garageForm.phone}
                    onChange={(e) => setGarageForm({ ...garageForm, phone: e.target.value })}
                    placeholder="0901234567"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Email</label>
                  <input
                    type="email"
                    value={garageForm.email}
                    onChange={(e) => setGarageForm({ ...garageForm, email: e.target.value })}
                    placeholder="contact@garage.vn"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Address *</label>
                  <input
                    type="text"
                    required
                    value={garageForm.address}
                    onChange={(e) => setGarageForm({ ...garageForm, address: e.target.value })}
                    placeholder="Street, district..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">City</label>
                  <input
                    type="text"
                    value={garageForm.city}
                    onChange={(e) => setGarageForm({ ...garageForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Total Bays</label>
                  <input
                    type="number"
                    min={1}
                    value={garageForm.totalBays}
                    onChange={(e) => setGarageForm({ ...garageForm, totalBays: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Active Bays</label>
                  <input
                    type="number"
                    min={0}
                    value={garageForm.activeBays}
                    onChange={(e) => setGarageForm({ ...garageForm, activeBays: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                {!editingGarage && (
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Initial Plan</label>
                    <select
                      value={garageForm.initialPlanCode}
                      onChange={(e) => setGarageForm({ ...garageForm, initialPlanCode: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                    >
                      <option value="TRIAL">14-Day Trial (Pro)</option>
                      {plans.map((p) => (
                        <option key={p.code} value={p.code}>Activate {p.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-[#282A3A]">
                <button
                  type="button"
                  onClick={() => setGarageModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGarage}
                  className="px-4 py-2 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50"
                >
                  {savingGarage ? 'Saving...' : (editingGarage ? 'Save Changes' : 'Create Garage')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Renew Plan Modal */}
      {activateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between bg-[#0213B2] text-white">
              <div>
                <h3 className="text-sm font-bold font-['Montserrat']">Activate / Renew Subscription Plan</h3>
                <p className="text-[11px] text-white/80">{activateTarget.garageName}</p>
              </div>
              <button type="button" onClick={() => setActivateTarget(null)} className="p-1 rounded hover:bg-white/15 cursor-pointer">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleActivateSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">Select Subscription Tier</label>
                <div className="grid grid-cols-1 gap-2">
                  {plans.map((p) => {
                    const selected = activateForm.planCode === p.code
                    return (
                      <button
                        type="button"
                        key={p.code}
                        onClick={() => setActivateForm({ ...activateForm, planCode: p.code })}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer transition-all ${
                          selected
                            ? 'border-[#0213B2] bg-[#EEF2FF] dark:bg-[#161C3B] dark:border-[#60A5FA]'
                            : 'border-slate-200 dark:border-[#282A3A] hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="font-bold font-['Montserrat'] text-slate-900 dark:text-white">{p.name} ({p.code})</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Staff: {p.maxUsers ?? 'Unlimited'} · Bays: {p.maxBays ?? '∞'} · Builds: {p.maxBuilds ?? '∞'}
                          </div>
                        </div>
                        <div className="text-right font-mono font-bold text-[#0213B2] dark:text-[#60A5FA]">
                          {formatVnd(activateForm.billingCycle === 'ANNUAL' ? p.annualPriceVnd : p.monthlyPriceVnd)}
                          <div className="text-[10px] font-normal text-slate-400">
                            /{activateForm.billingCycle === 'ANNUAL' ? 'year' : 'month'}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Billing Cycle</label>
                  <select
                    value={activateForm.billingCycle}
                    onChange={(e) => handleCycleChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-semibold"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual (~15–20% off)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Duration (Months)</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={activateForm.durationMonths}
                    onChange={(e) => setActivateForm({ ...activateForm, durationMonths: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activateForm.extendExisting}
                  onChange={(e) => setActivateForm({ ...activateForm, extendExisting: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Extend from remaining expiration date if currently active on the same tier</span>
              </label>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Simulated Payment Amount:</span>
                <span className="font-mono font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                  {formatVnd(estimatedPaymentVnd)}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActivateTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={activating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  <span>{activating ? 'Activating...' : 'Confirm Activation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
