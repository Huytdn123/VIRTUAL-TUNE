import React, { useState } from 'react'
import { adminService, formatVnd } from '../../services/adminService'

const EMPTY_PLAN_FORM = {
  code: '',
  name: '',
  monthlyPriceVnd: 499000,
  annualPriceVnd: 4990000,
  maxUsers: '',
  maxBays: '',
  maxBuilds: '',
  crmLevel: 'BASIC',
  whiteLabelLogo: true,
  whiteLabelColor: false,
  hidePlatformBrand: false,
  exportImage: true,
  exportVideo360: false,
  active: true
}

function FeatureRow({ label, enabled }) {
  return (
    <div className="flex items-center justify-between text-xs py-1">
      <span className="text-slate-600 dark:text-slate-300">{label}</span>
      <span className={`material-symbols-outlined text-base ${enabled ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`}>
        {enabled ? 'check_circle' : 'cancel'}
      </span>
    </div>
  )
}

export default function AdminPlansTab({ plans, onRefresh, onToast }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [form, setForm] = useState(EMPTY_PLAN_FORM)
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditingPlan(null)
    setForm(EMPTY_PLAN_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditingPlan(p)
    setForm({
      code: p.code || '',
      name: p.name || '',
      monthlyPriceVnd: p.monthlyPriceVnd ?? 0,
      annualPriceVnd: p.annualPriceVnd ?? 0,
      maxUsers: p.maxUsers ?? '',
      maxBays: p.maxBays ?? '',
      maxBuilds: p.maxBuilds ?? '',
      crmLevel: p.crmLevel || 'BASIC',
      whiteLabelLogo: Boolean(p.whiteLabelLogo),
      whiteLabelColor: Boolean(p.whiteLabelColor),
      hidePlatformBrand: Boolean(p.hidePlatformBrand),
      exportImage: Boolean(p.exportImage),
      exportVideo360: Boolean(p.exportVideo360),
      active: p.active !== false
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.code.trim() || !form.name.trim()) {
      setFormError('Plan code and name are required.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        monthlyPriceVnd: Number(form.monthlyPriceVnd),
        annualPriceVnd: Number(form.annualPriceVnd),
        maxUsers: form.maxUsers === '' ? null : Number(form.maxUsers),
        maxBays: form.maxBays === '' ? null : Number(form.maxBays),
        maxBuilds: form.maxBuilds === '' ? null : Number(form.maxBuilds),
        crmLevel: form.crmLevel,
        whiteLabelLogo: Boolean(form.whiteLabelLogo),
        whiteLabelColor: Boolean(form.whiteLabelColor),
        hidePlatformBrand: Boolean(form.hidePlatformBrand),
        exportImage: Boolean(form.exportImage),
        exportVideo360: Boolean(form.exportVideo360),
        active: Boolean(form.active)
      }
      if (editingPlan) {
        await adminService.updatePlan(editingPlan.planId, payload)
        onToast(`Updated subscription plan "${payload.name}"`)
      } else {
        await adminService.createPlan(payload)
        onToast(`Created subscription plan "${payload.name}"`)
      }
      setModalOpen(false)
      await onRefresh()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save subscription plan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#14151D] p-4 rounded-2xl border border-slate-200 dark:border-[#282A3A]">
        <div>
          <h2 className="text-sm font-bold font-['Montserrat'] text-slate-900 dark:text-white">
            SaaS Subscription Tiers &amp; Feature Quotas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Starter (499k) · Pro (899k) · Business (1.490k). Annual billing offers ~15–20% savings over monthly billing.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">add_card</span>
          <span>Create Plan</span>
        </button>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((p) => (
          <div
            key={p.planId}
            className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] p-5 flex flex-col justify-between shadow-xs"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-[#161C3B] text-[#0213B2] dark:text-[#60A5FA] uppercase">
                    {p.code}
                  </span>
                  <h3 className="text-lg font-extrabold font-['Montserrat'] text-slate-900 dark:text-white mt-2">
                    {p.name}
                  </h3>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-slate-200 text-slate-600'}`}>
                  {p.active ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div className="mt-3 pb-3 border-b border-slate-100 dark:border-[#282A3A]">
                <div className="text-2xl font-extrabold font-mono text-[#0213B2] dark:text-[#60A5FA]">
                  {formatVnd(p.monthlyPriceVnd)}
                  <span className="text-xs font-normal text-slate-400"> / month</span>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  Annual: {formatVnd(p.annualPriceVnd)} / year
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-[#1B1D28] p-2.5 rounded-xl border border-slate-100 dark:border-[#282A3A]">
                <div>
                  <div className="text-[10px] text-slate-400">Staff Limit</div>
                  <div className="font-mono font-bold text-xs text-slate-900 dark:text-white mt-0.5">
                    {p.maxUsers ?? 'Unlimited'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Bays</div>
                  <div className="font-mono font-bold text-xs text-slate-900 dark:text-white mt-0.5">
                    {p.maxBays ?? '∞'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Builds</div>
                  <div className="font-mono font-bold text-xs text-slate-900 dark:text-white mt-0.5">
                    {p.maxBuilds ?? '∞'}
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-0.5">
                <div className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-600 dark:text-slate-300">CRM Level</span>
                  <span className="font-mono font-bold text-[#0213B2] dark:text-[#60A5FA]">
                    {p.crmLevel === 'FULL' ? 'FULL' : 'BASIC'}
                  </span>
                </div>
                <FeatureRow label="White-label Garage Logo" enabled={p.whiteLabelLogo} />
                <FeatureRow label="White-label Primary Color" enabled={p.whiteLabelColor} />
                <FeatureRow label="Hide VIRTUAL TUNE Branding" enabled={p.hidePlatformBrand} />
                <FeatureRow label="High-Res Image Export" enabled={p.exportImage} />
                <FeatureRow label="360° Spin Video Export" enabled={p.exportVideo360} />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#282A3A] flex items-center justify-between">
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <strong className="text-emerald-600 dark:text-emerald-400">{p.activeGarageCount}</strong> paid ·{' '}
                <strong className="text-blue-600 dark:text-blue-400">{p.trialGarageCount}</strong> trial
              </div>
              <button
                type="button"
                onClick={() => openEdit(p)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">edit</span>
                <span>Edit</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Plan Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between bg-[#0213B2] text-white">
              <h3 className="text-sm font-bold font-['Montserrat']">
                {editingPlan ? `Update Plan: ${editingPlan.name}` : 'Create New Subscription Plan'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-white/15 cursor-pointer">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 max-h-[82vh] overflow-y-auto text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-600 dark:text-red-300 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Plan Code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="STARTER / PRO / BUSINESS"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Display Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Monthly Price (VND) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.monthlyPriceVnd}
                    onChange={(e) => setForm({ ...form, monthlyPriceVnd: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Annual Price (VND) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.annualPriceVnd}
                    onChange={(e) => setForm({ ...form, annualPriceVnd: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Max Staff</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Blank = ∞"
                    value={form.maxUsers}
                    onChange={(e) => setForm({ ...form, maxUsers: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Max Bays</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Blank = ∞"
                    value={form.maxBays}
                    onChange={(e) => setForm({ ...form, maxBays: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Max Builds</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Blank = ∞"
                    value={form.maxBuilds}
                    onChange={(e) => setForm({ ...form, maxBuilds: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">CRM Level</label>
                <select
                  value={form.crmLevel}
                  onChange={(e) => setForm({ ...form, crmLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                >
                  <option value="BASIC">BASIC</option>
                  <option value="FULL">FULL</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {[
                  ['whiteLabelLogo', 'White-label Logo'],
                  ['whiteLabelColor', 'White-label Primary Color'],
                  ['hidePlatformBrand', 'Hide VIRTUAL TUNE Brand'],
                  ['exportImage', 'High-Res Image Export'],
                  ['exportVideo360', '360° Video Export'],
                  ['active', 'Active (Visible)']
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form[key])}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200 dark:border-[#282A3A]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0213B2] text-white font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50">
                  {saving ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
