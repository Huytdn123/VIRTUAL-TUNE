import React, { useState, useEffect } from 'react'
import { authApi } from '../../services/api'
import { getEnglishApiError } from '../../utils/authErrorMessages'

const ROLE_LABELS = {
  GARAGE_OWNER: 'Garage Owner',
  LEAD_TECHNICIAN: 'Lead Technician',
  STAFF: 'Staff'
}

const WORK_GROUP_LABELS = {
  SALES: 'Sales',
  TECHNICIAN: 'Technician'
}

export default function StaffHandoverModal({
  targetUser,
  mode,
  onClose,
  onConfirm
}) {
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState(null)
  const [recipientId, setRecipientId] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const loadSummary = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await authApi.getHandoverSummary(targetUser.id)
        if (!active) return
        setSummary(data)
        if (data?.eligibleRecipients?.length > 0) {
          setRecipientId(String(data.eligibleRecipients[0].id))
        }
      } catch (err) {
        if (!active) return
        setError(getEnglishApiError(err, 'Could not load assigned leads and work orders.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadSummary()
    return () => {
      active = false
    }
  }, [targetUser.id])

  const openLeads = summary?.openLeadsCount || 0
  const openWos = summary?.openWorkOrdersCount || 0
  const needsHandover = openLeads > 0 || openWos > 0
  const willArchive = mode === 'REMOVE' && Boolean(summary?.hasRelatedData)

  const handleConfirm = async () => {
    if (submitting) return
    if (needsHandover && !recipientId) {
      setError('Please select a handover recipient before confirming.')
      return
    }
    setSubmitting(true)
    setError(null)
    const payload = needsHandover
      ? { handoverRecipientUserId: Number(recipientId), confirmHandover: true }
      : { confirmHandover: true }
    await onConfirm(payload)
    setSubmitting(false)
  }

  let titleText = `Lock Account: ${targetUser.fullName}`
  if (mode === 'REMOVE') {
    titleText = willArchive
      ? `Archive Account: ${targetUser.fullName}`
      : `Delete Account: ${targetUser.fullName}`
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titleText}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close handover modal"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm cursor-default"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#282A3A] pb-3">
          <h3 className="text-base font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            {titleText}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {loading && (
          <div className="py-8 text-center text-xs text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-[#0213B2] border-t-transparent rounded-full animate-spin" />
            <span>Checking assigned CRM leads and work orders...</span>
          </div>
        )}

        {!loading && summary && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
                <div className="text-slate-500 dark:text-slate-300">Open CRM Leads</div>
                <div className="text-xl font-extrabold text-[#111827] dark:text-white mt-1">
                  {openLeads}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]">
                <div className="text-slate-500 dark:text-slate-300">Active Work Orders</div>
                <div className="text-xl font-extrabold text-[#111827] dark:text-white mt-1">
                  {openWos}
                </div>
              </div>
            </div>

            {mode === 'LOCK' && (
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Locking immediately signs out all active sessions for this user and frees 1 staff seat.
              </p>
            )}

            {mode === 'REMOVE' && willArchive && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 leading-relaxed">
                This staff member has related records (quotations, builds, work orders, or leads). Their account will be <strong>Archived (ARCHIVED)</strong> to preserve audit history while freeing their seat.
              </div>
            )}

            {mode === 'REMOVE' && !willArchive && (
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                This staff member has no related records. Their account will be <strong>permanently deleted</strong>.
              </p>
            )}

            {needsHandover && (
              <div className="space-y-1.5">
                <label
                  htmlFor="handover-recipient"
                  className="block font-semibold text-slate-800 dark:text-slate-100"
                >
                  Select Handover Recipient <span className="text-red-600">*</span>
                </label>
                <select
                  id="handover-recipient"
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-[12px] bg-slate-50 dark:bg-[#1B1D28] border border-slate-300 dark:border-[#282A3A] text-[#111827] dark:text-white text-sm"
                >
                  {summary.eligibleRecipients.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fullName} — {ROLE_LABELS[r.role] || r.role}
                      {r.workGroup ? ` (${WORK_GROUP_LABELS[r.workGroup] || r.workGroup})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-4 rounded-[12px] bg-slate-100 dark:bg-[#1B1D28] text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || (needsHandover && !recipientId)}
                onClick={handleConfirm}
                className="h-11 px-5 rounded-[12px] bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-55"
              >
                {submitting
                  ? 'Processing...'
                  : mode === 'LOCK'
                    ? 'Confirm Handover & Lock'
                    : willArchive
                      ? 'Confirm & Archive'
                      : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
