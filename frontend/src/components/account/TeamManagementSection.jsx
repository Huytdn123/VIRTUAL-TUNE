import React, { useState } from 'react'

const ROLE_LABELS = {
  GARAGE_OWNER: 'Garage Owner',
  LEAD_TECHNICIAN: 'Lead Technician',
  STAFF: 'Staff (Sales / Tech)',
  ADMIN: 'Platform Admin',
  GUEST: 'Guest'
}

function getQuotaPercentage(usedCount, maxUsers) {
  if (!maxUsers || maxUsers <= 0) return 20
  return Math.min(100, Math.round((usedCount / maxUsers) * 100))
}

function getStatusBadgeClass(status) {
  if (status === 'ACTIVE') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800'
  }
  return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800'
}

export default function TeamManagementSection({
  teamUsers,
  teamLoading,
  currentUser,
  role,
  subscription,
  isReadOnly,
  onCreateStaff,
  onUpdateStaffRole,
  onToggleStaffStatus,
  onDeleteStaff
}) {
  const isOwner = role === 'GARAGE_OWNER'
  const isAdminReadOnly = role === 'ADMIN'

  const maxUsers = subscription?.maxUsers ?? null
  const nonAdminCount = teamUsers.filter(u => u.role !== 'ADMIN').length
  const quotaReached = isOwner && maxUsers !== null && nonAdminCount >= maxUsers
  const canCreate = isOwner && !isReadOnly && !quotaReached

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    username: '',
    role: 'STAFF',
    password: ''
  })

  const handleFieldChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmitCreate = async (e) => {
    e.preventDefault()
    if (!canCreate) return
    setCreating(true)
    const ok = await onCreateStaff({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      username: form.username.trim() || undefined,
      role: form.role,
      password: form.password
    })
    setCreating(false)
    if (ok) {
      setForm({ fullName: '', email: '', phone: '', username: '', role: 'STAFF', password: '' })
      setShowCreateForm(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Plan Quota Card */}
      <div
        className="rounded-2xl p-6 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-4"
        data-preserve-white="true"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
              Team &amp; Staff Management
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {isAdminReadOnly
                ? 'Platform Admin Mode — Read-only overview of all platform accounts.'
                : 'Create staff accounts, assign Lead Technician / Staff roles, lock/unlock, or remove members.'}
            </p>
          </div>

          {isOwner && (
            <button
              type="button"
              disabled={!canCreate}
              onClick={() => setShowCreateForm(prev => !prev)}
              className="px-4 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-base">person_add</span>
              <span>{showCreateForm ? 'Close Form' : 'Add Staff Member'}</span>
            </button>
          )}
        </div>

        {/* Quota Progress Bar for Garage Owner */}
        {isOwner && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Staff quota for <strong className="text-[#0213B2] dark:text-[#60A5FA]">{subscription?.planName || 'Pro'}</strong> Plan
                {subscription?.effectiveStatus === 'TRIAL' ? ' (14-Day Free Trial)' : ''}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {maxUsers !== null ? `${nonAdminCount} / ${maxUsers} accounts` : `${nonAdminCount} accounts (Unlimited)`}
              </span>
            </div>

            {maxUsers !== null && (
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#282A3A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${quotaReached ? 'bg-amber-500' : 'bg-[#0213B2] dark:bg-[#60A5FA]'}`}
                  style={{ width: `${getQuotaPercentage(nonAdminCount, maxUsers)}%` }}
                />
              </div>
            )}

            {quotaReached && (
              <div className="pt-1 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300 font-medium">
                <span className="material-symbols-outlined text-base shrink-0">upgrade</span>
                <span>
                  Maximum limit of {maxUsers} accounts reached for the {subscription?.planName} plan. Please upgrade your subscription to add more staff.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Create Staff Form */}
        {showCreateForm && canCreate && (
          <form
            onSubmit={handleSubmitCreate}
            className="pt-4 border-t border-slate-100 dark:border-[#282A3A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <div>
              <label htmlFor="staff-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="staff-fullname"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                placeholder="e.g. Tran Minh Duc"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs"
              />
            </div>

            <div>
              <label htmlFor="staff-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Email <span className="text-red-600">*</span>
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                placeholder="staff@garage.vn"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs font-mono"
              />
            </div>

            <div>
              <label htmlFor="staff-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Phone Number
              </label>
              <input
                id="staff-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                placeholder="0912 345 678"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs font-mono"
              />
            </div>

            <div>
              <label htmlFor="staff-username" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Username <span className="text-slate-400 font-normal">(auto-generated if blank)</span>
              </label>
              <input
                id="staff-username"
                type="text"
                value={form.username}
                onChange={(e) => handleFieldChange('username', e.target.value)}
                placeholder="e.g. duc_sales"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs font-mono"
              />
            </div>

            <div>
              <label htmlFor="staff-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Role <span className="text-red-600">*</span>
              </label>
              <select
                id="staff-role"
                value={form.role}
                onChange={(e) => handleFieldChange('role', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs"
              >
                <option value="STAFF">STAFF — Sales / Technician</option>
                <option value="LEAD_TECHNICIAN">LEAD_TECHNICIAN — Lead Technician</option>
              </select>
            </div>

            <div>
              <label htmlFor="staff-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Initial Password <span className="text-red-600">*</span>
              </label>
              <input
                id="staff-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1D28] text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Staff Account'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Team Members Table */}
      <div
        className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm overflow-hidden"
        data-preserve-white="true"
      >
        {teamLoading ? (
          <div className="p-12 text-center text-xs text-slate-500 font-mono">
            Loading team accounts...
          </div>
        ) : teamUsers.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No team members found in this workshop.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Contact</th>
                  {isAdminReadOnly && <th className="py-3 px-4">Workshop</th>}
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  {isOwner && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A] text-xs">
                {teamUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id
                  const isStaffRow = u.role === 'STAFF' || u.role === 'LEAD_TECHNICIAN'
                  const canManageRow = isOwner && !isReadOnly && !isSelf && isStaffRow
                  const isLocked = u.status !== 'ACTIVE'

                  const lockActionLabel = isLocked ? 'Unlock' : 'Lock'
                  const lockActionIcon = isLocked ? 'lock_open' : 'lock'
                  const lockActionTitle = isLocked ? 'Unlock account' : 'Lock account'
                  const nextStatus = isLocked ? 'ACTIVE' : 'LOCKED'

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#111827] dark:text-[#F8FAFC] flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] dark:bg-[#1E293B] text-[#0213B2] dark:text-[#60A5FA] text-[10px] font-mono">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">@{u.username}</div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        <div>{u.email}</div>
                        {u.phone && <div className="text-slate-400">{u.phone}</div>}
                      </td>

                      {isAdminReadOnly && (
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          {u.garageName || '—'}
                        </td>
                      )}

                      <td className="py-3.5 px-4">
                        {canManageRow ? (
                          <select
                            aria-label={`Role for ${u.fullName}`}
                            value={u.role}
                            onChange={(e) => onUpdateStaffRole(u.id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs font-semibold"
                          >
                            <option value="STAFF">STAFF</option>
                            <option value="LEAD_TECHNICIAN">LEAD_TECHNICIAN</option>
                          </select>
                        ) : (
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${getStatusBadgeClass(u.status)}`}>
                          {u.status === 'ACTIVE' ? 'ACTIVE' : 'LOCKED'}
                        </span>
                      </td>

                      {isOwner && (
                        <td className="py-3.5 px-4 text-right">
                          {canManageRow ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleStaffStatus(u.id, nextStatus)}
                                title={lockActionTitle}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-sm">
                                  {lockActionIcon}
                                </span>
                                <span>{lockActionLabel}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onDeleteStaff(u.id, u.fullName)}
                                title="Delete account"
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
