import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { extractRelativePath } from '../auth/AuthSplitLayout'
import StaffHandoverModal from './StaffHandoverModal'

const ROLE_LABELS = {
  GARAGE_OWNER: 'Garage Owner',
  LEAD_TECHNICIAN: 'Lead Technician',
  STAFF: 'Staff',
  ADMIN: 'Platform Admin'
}

const WORK_GROUP_LABELS = {
  SALES: 'Sales',
  TECHNICIAN: 'Technician'
}

function getStatusBadge(user) {
  const st = (user.status || 'ACTIVE').toUpperCase()
  if (st === 'ACTIVE') {
    if (user.emailVerified === false) {
      return {
        label: 'Unverified Email',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
      }
    }
    return {
      label: 'ACTIVE',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
    }
  }
  if (st === 'PENDING') {
    if (user.invitationExpired) {
      return {
        label: 'Invite Expired (7d)',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
      }
    }
    return {
      label: 'PENDING',
      cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
    }
  }
  if (st === 'LOCKED') {
    return {
      label: 'LOCKED',
      cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
    }
  }
  return {
    label: 'ARCHIVED',
    cls: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
  }
}

export default function TeamManagementSection({
  teamUsers,
  teamLoading,
  currentUser,
  role,
  subscription,
  isReadOnly,
  adminGarages = [],
  selectedGarageFilter = '',
  onChangeGarageFilter,
  onInviteStaff,
  onResendInvite,
  onCancelInvite,
  onUpdateStaffRole,
  onLockStaffWithHandover,
  onUnlockStaff,
  onRemoveOrArchiveStaff,
  onSendResetLink,
  onAdminManualVerify,
  onOpenPlanTab
}) {
  const isOwner = role === 'GARAGE_OWNER'
  const isAdminReadOnly = role === 'ADMIN'

  const staffMembers = teamUsers.filter(
    (u) => u.role === 'STAFF' || u.role === 'LEAD_TECHNICIAN'
  )
  const activeCount = staffMembers.filter((u) => u.status === 'ACTIVE').length
  const pendingCount = staffMembers.filter(
    (u) => u.status === 'PENDING' && !u.invitationExpired
  ).length
  const occupiedSeats = activeCount + pendingCount
  const maxUsers = subscription?.maxUsers ?? null
  const seatLimitReached = isOwner && maxUsers !== null && occupiedSeats >= maxUsers
  const canInvite = isOwner && !isReadOnly && !seatLimitReached

  const [showInviteForm, setShowInviteForm] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [devPreviewBox, setDevPreviewBox] = useState(null)
  const [inviteForm, setInviteForm] = useState({
    fullName: '',
    email: '',
    role: 'STAFF',
    workGroup: 'SALES'
  })
  const [formErrors, setFormErrors] = useState({})
  const [pendingRoleChange, setPendingRoleChange] = useState(null)
  const [handoverModal, setHandoverModal] = useState(null)

  const handleInviteSubmit = async (e) => {
    e.preventDefault()
    if (!canInvite || inviting) return

    const errs = {}
    if (!inviteForm.fullName.trim()) errs.fullName = 'Please enter staff full name.'
    if (!inviteForm.email.trim() || !inviteForm.email.includes('@')) {
      errs.email = 'Please enter a valid email address.'
    }
    setFormErrors(errs)
    if (Object.keys(errs).length > 0) return

    setInviting(true)
    const res = await onInviteStaff({
      fullName: inviteForm.fullName.trim(),
      email: inviteForm.email.trim(),
      role: inviteForm.role,
      workGroup: inviteForm.workGroup,
      frontendOrigin: window.location.origin
    })
    setInviting(false)

    if (res?.success) {
      setInviteForm({ fullName: '', email: '', role: 'STAFF', workGroup: 'SALES' })
      setShowInviteForm(false)
      if (res.devInviteLink) {
        setDevPreviewBox({
          title: `Staff Invitation Link (${res.user?.email})`,
          link: res.devInviteLink
        })
      }
    }
  }

  const quotaPct =
    maxUsers && maxUsers > 0 ? Math.min(100, Math.round((occupiedSeats / maxUsers) * 100)) : 20

  let inviteTooltip = ''
  if (isReadOnly) {
    inviteTooltip = 'Garage is in read-only mode. Renew your subscription to unlock.'
  } else if (seatLimitReached) {
    inviteTooltip = `Staff seat limit (${maxUsers}) reached for your current plan. Upgrade plan to invite more.`
  }

  return (
    <div className="space-y-6">
      {pendingRoleChange && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close"
            onClick={() => setPendingRoleChange(null)}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm cursor-default"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold font-['Montserrat'] text-[#111827] dark:text-white">
              Confirm Role / Work Group Change
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to update <strong>{pendingRoleChange.fullName}</strong> to{' '}
              <strong>{ROLE_LABELS[pendingRoleChange.nextRole]}</strong>
              {pendingRoleChange.nextWorkGroup
                ? ` (${WORK_GROUP_LABELS[pendingRoleChange.nextWorkGroup]})`
                : ''}
              ?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingRoleChange(null)}
                className="h-10 px-4 rounded-[12px] bg-slate-100 dark:bg-[#1B1D28] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateStaffRole(
                    pendingRoleChange.userId,
                    pendingRoleChange.nextRole,
                    pendingRoleChange.nextWorkGroup
                  )
                  setPendingRoleChange(null)
                }}
                className="h-10 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Change
              </button>
            </div>
          </div>
        </div>
      )}

      {handoverModal && (
        <StaffHandoverModal
          targetUser={handoverModal.user}
          mode={handoverModal.mode}
          onClose={() => setHandoverModal(null)}
          onConfirm={async (handoverPayload) => {
            if (handoverModal.mode === 'LOCK') {
              await onLockStaffWithHandover(handoverModal.user.id, handoverPayload)
            } else {
              await onRemoveOrArchiveStaff(handoverModal.user.id, handoverPayload)
            }
            setHandoverModal(null)
          }}
        />
      )}

      {isOwner && isReadOnly && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined text-lg shrink-0 mt-0.5">info</span>
            <div className="space-y-0.5">
              <div className="font-bold">Garage is in read-only mode. Renew your subscription to unlock.</div>
              <div>
                You can still lock/archive staff, cancel pending invitations, and send password-reset links. New invitations, unlocking, and role changes are disabled.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenPlanTab}
            className="h-10 px-4 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Renew / Upgrade Plan
          </button>
        </div>
      )}

      {devPreviewBox && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">developer_mode</span>
              <span>{devPreviewBox.title} (Dev Preview)</span>
            </div>
            <p className="text-amber-800 dark:text-amber-300 break-all">{devPreviewBox.link}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={extractRelativePath(devPreviewBox.link)}
              className="h-10 px-4 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white font-bold inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">open_in_new</span>
              <span>Open Link</span>
            </Link>
            <button
              type="button"
              onClick={() => setDevPreviewBox(null)}
              className="p-2 rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-200/40 cursor-pointer"
              aria-label="Close"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        </div>
      )}

      <div
        className="rounded-2xl p-6 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
              Team &amp; Staff Management
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-0.5">
              {isAdminReadOnly
                ? 'Platform Admin Mode — Read-only overview by garage with manual email verification (ADM-09).'
                : 'Invite staff by email (7-day link, self-set password), assign Sales / Technician groups, and hand over work when locking.'}
            </p>
          </div>

          {isAdminReadOnly && (
            <div className="flex items-center gap-2">
              <label htmlFor="admin-garage-filter" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Filter by garage:
              </label>
              <select
                id="admin-garage-filter"
                value={selectedGarageFilter}
                onChange={(e) => onChangeGarageFilter(e.target.value)}
                className="h-11 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs text-[#111827] dark:text-white"
              >
                <option value="">All Garages</option>
                {adminGarages.map((g) => (
                  <option key={g.garageId} value={g.garageId}>
                    {g.displayName || g.garageName} (#{g.garageId})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isOwner && (
            <div className="flex items-center gap-2 self-start sm:self-auto" title={inviteTooltip}>
              {(seatLimitReached || isReadOnly) && (
                <button
                  type="button"
                  onClick={onOpenPlanTab}
                  className="h-11 px-4 rounded-[12px] bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold font-['Montserrat'] cursor-pointer"
                >
                  Upgrade Plan
                </button>
              )}
              <button
                type="button"
                disabled={!canInvite}
                title={inviteTooltip}
                onClick={() => setShowInviteForm((prev) => !prev)}
                className="h-11 px-4 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-base">mail</span>
                <span>{showInviteForm ? 'Close Form' : 'Invite Staff via Email'}</span>
              </button>
            </div>
          )}
        </div>

        {isOwner && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Staff seat quota for{' '}
                <strong className="text-[#0213B2] dark:text-[#60A5FA]">
                  {subscription?.planName || 'Pro'}
                </strong>{' '}
                Plan{subscription?.effectiveStatus === 'TRIAL' ? ' (14-Day Trial)' : ''}
              </span>
              <span className="font-bold text-slate-900 dark:text-white">
                {activeCount} active, {pendingCount} pending /{' '}
                {maxUsers !== null ? maxUsers : 'Unlimited'}
              </span>
            </div>

            {maxUsers !== null && (
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-[#282A3A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    seatLimitReached ? 'bg-amber-500' : 'bg-[#0213B2] dark:bg-[#60A5FA]'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            )}

            {seatLimitReached && (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
                <span>
                  All {maxUsers}/{maxUsers} staff seats are occupied (ACTIVE + PENDING). Invite and Unlock buttons are disabled.
                </span>
                <button
                  type="button"
                  onClick={onOpenPlanTab}
                  className="font-bold underline cursor-pointer"
                >
                  Upgrade Plan Now
                </button>
              </div>
            )}
          </div>
        )}

        {showInviteForm && canInvite && (
          <form
            onSubmit={handleInviteSubmit}
            noValidate
            className="pt-4 border-t border-slate-100 dark:border-[#282A3A] space-y-4"
          >
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-[#161C3B]/60 border border-blue-200 dark:border-blue-900/50 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-[#0213B2] dark:text-[#60A5FA] shrink-0">
                tips_and_updates
              </span>
              <span>
                Staff member doesn&apos;t have an email yet? Help them create a free email first before inviting. No temporary passwords are used.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="inv-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="inv-fullname"
                  type="text"
                  value={inviteForm.fullName}
                  onChange={(e) => {
                    setInviteForm((p) => ({ ...p, fullName: e.target.value }))
                    setFormErrors((p) => ({ ...p, fullName: null }))
                  }}
                  placeholder="e.g. Tran Minh Duc"
                  className={`w-full h-12 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border text-sm ${
                    formErrors.fullName
                      ? 'border-red-500'
                      : 'border-slate-300 dark:border-[#282A3A]'
                  }`}
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="inv-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Staff Email <span className="text-red-600">*</span>
                </label>
                <input
                  id="inv-email"
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) => {
                    setInviteForm((p) => ({ ...p, email: e.target.value }))
                    setFormErrors((p) => ({ ...p, email: null }))
                  }}
                  placeholder="duc.tran@workshop.vn"
                  className={`w-full h-12 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border text-sm ${
                    formErrors.email
                      ? 'border-red-500'
                      : 'border-slate-300 dark:border-[#282A3A]'
                  }`}
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="inv-role" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Role <span className="text-red-600">*</span>
                </label>
                <select
                  id="inv-role"
                  value={inviteForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value
                    setInviteForm((p) => ({
                      ...p,
                      role: nextRole,
                      workGroup: nextRole === 'LEAD_TECHNICIAN' ? 'TECHNICIAN' : p.workGroup
                    }))
                  }}
                  className="w-full h-12 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-sm"
                >
                  <option value="STAFF">Staff (STAFF)</option>
                  <option value="LEAD_TECHNICIAN">Lead Technician (LEAD_TECHNICIAN)</option>
                </select>
              </div>

              <div>
                <label htmlFor="inv-workgroup" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Work Group <span className="text-red-600">*</span>
                </label>
                <select
                  id="inv-workgroup"
                  value={inviteForm.workGroup}
                  onChange={(e) => setInviteForm((p) => ({ ...p, workGroup: e.target.value }))}
                  className="w-full h-12 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-sm"
                >
                  <option value="SALES">Sales</option>
                  <option value="TECHNICIAN">Technician</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInviteForm(false)}
                className="h-11 px-4 rounded-[12px] bg-slate-100 dark:bg-[#1B1D28] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={inviting}
                className="h-11 px-5 rounded-[12px] bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold flex items-center gap-2 cursor-pointer disabled:opacity-55"
              >
                {inviting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sending Invitation...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-base">send</span>
                    <span>Send Email Invitation</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      <div
        className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm overflow-hidden"
      >
        {teamLoading ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-300 flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-[#0213B2] border-t-transparent rounded-full animate-spin" />
            <span>Loading staff list...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                  <th className="py-3.5 px-4">Staff Member</th>
                  {isAdminReadOnly && <th className="py-3.5 px-4">Garage</th>}
                  <th className="py-3.5 px-4">Role &amp; Work Group</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A] text-xs">
                {teamUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id
                  const isTargetOwnerOrAdmin =
                    u.role === 'GARAGE_OWNER' || u.role === 'ADMIN'
                  const isPending = u.status === 'PENDING'
                  const isLocked = u.status === 'LOCKED'
                  const isArchived = u.status === 'ARCHIVED'
                  const badge = getStatusBadge(u)

                  const unlockBlockedReason = isReadOnly
                    ? 'Garage is in read-only mode. Renew your subscription to unlock.'
                    : seatLimitReached
                      ? `Staff seat limit (${maxUsers}) reached. Upgrade your plan to unlock.`
                      : ''

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                          <span>{u.fullName}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-[#0213B2]/10 text-[#0213B2] dark:text-[#93C5FD] text-[10px]">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 dark:text-slate-300">{u.email}</div>
                      </td>

                      {isAdminReadOnly && (
                        <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200">
                          {u.garageName || 'Platform'}
                        </td>
                      )}

                      <td className="py-3.5 px-4">
                        {isOwner && !isSelf && !isTargetOwnerOrAdmin && !isArchived && !isPending ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label={`Change role for ${u.fullName}`}
                              disabled={isReadOnly}
                              value={u.role}
                              onChange={(e) =>
                                setPendingRoleChange({
                                  userId: u.id,
                                  fullName: u.fullName,
                                  nextRole: e.target.value,
                                  nextWorkGroup:
                                    e.target.value === 'LEAD_TECHNICIAN'
                                      ? 'TECHNICIAN'
                                      : u.workGroup || 'SALES'
                                })
                              }
                              className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs disabled:opacity-55"
                            >
                              <option value="STAFF">Staff</option>
                              <option value="LEAD_TECHNICIAN">Lead Technician</option>
                            </select>

                            <select
                              aria-label={`Change work group for ${u.fullName}`}
                              disabled={isReadOnly}
                              value={u.workGroup || 'SALES'}
                              onChange={(e) =>
                                setPendingRoleChange({
                                  userId: u.id,
                                  fullName: u.fullName,
                                  nextRole: u.role,
                                  nextWorkGroup: e.target.value
                                })
                              }
                              className="h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-xs disabled:opacity-55"
                            >
                              <option value="SALES">Sales</option>
                              <option value="TECHNICIAN">Technician</option>
                            </select>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div className="font-semibold text-slate-800 dark:text-slate-100">
                              {ROLE_LABELS[u.role] || u.role}
                            </div>
                            {u.workGroup && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-300">
                                Group: {WORK_GROUP_LABELS[u.workGroup] || u.workGroup}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {isAdminReadOnly && u.role === 'GARAGE_OWNER' && u.emailVerified === false && (
                          <button
                            type="button"
                            onClick={() => onAdminManualVerify(u.id)}
                            className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Verify Manually
                          </button>
                        )}

                        {isOwner && !isSelf && !isTargetOwnerOrAdmin && !isArchived && (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {isPending ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isReadOnly}
                                  title={isReadOnly ? 'Garage is in read-only mode.' : ''}
                                  onClick={async () => {
                                    const res = await onResendInvite(u.invitationId || u.id)
                                    if (res?.devInviteLink) {
                                      setDevPreviewBox({
                                        title: `Resent Invitation Link (${u.email})`,
                                        link: res.devInviteLink
                                      })
                                    }
                                  }}
                                  className="h-9 px-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold cursor-pointer disabled:opacity-45"
                                >
                                  Resend Invite
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancelInvite(u.invitationId || u.id, u.fullName)}
                                  className="h-9 px-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 font-semibold cursor-pointer"
                                >
                                  Cancel Invite
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await onSendResetLink(u.id, u.email)
                                    if (res?.devResetLink) {
                                      setDevPreviewBox({
                                        title: `Password Reset Link (${u.email})`,
                                        link: res.devResetLink
                                      })
                                    }
                                  }}
                                  className="h-9 px-2.5 rounded-lg bg-slate-100 dark:bg-[#1B1D28] hover:bg-slate-200 dark:hover:bg-[#252838] text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                >
                                  Send Reset Link
                                </button>

                                {isLocked ? (
                                  <button
                                    type="button"
                                    disabled={isReadOnly || seatLimitReached}
                                    title={unlockBlockedReason}
                                    onClick={() => onUnlockStaff(u.id)}
                                    className="h-9 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                  >
                                    Unlock
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setHandoverModal({ user: u, mode: 'LOCK' })}
                                    className="h-9 px-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold cursor-pointer"
                                  >
                                    Lock
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setHandoverModal({ user: u, mode: 'REMOVE' })}
                                  className="h-9 px-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 font-semibold cursor-pointer"
                                >
                                  Delete / Archive
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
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
