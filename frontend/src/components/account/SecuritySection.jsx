import React, { useState } from 'react'
import { evaluatePasswordStrength } from '../auth/AuthSplitLayout'

export default function SecuritySection({
  securityForm,
  setSecurityForm,
  handlePasswordSubmit,
  passwordSaving,
  onLogoutAllDevices,
  loggingOutAll
}) {
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const strength = evaluatePasswordStrength(securityForm.newPassword)

  const inputCls =
    'w-full h-12 px-4 pr-11 rounded-[12px] bg-[#F8FAFC] dark:bg-[#1A1C26] border border-slate-300 dark:border-[#282A3A] text-[#111827] dark:text-[#F8FAFC] text-sm outline-none focus:border-[#0213B2] focus:ring-2 focus:ring-[#0213B2]/20 transition-colors'

  return (
    <div className="space-y-6">
      <div
        className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm"
      >
        <div className="max-w-2xl space-y-6">
          <div>
            <h2 className="text-lg font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
              Change Password
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
              For your account security, changing your password signs out all active sessions across all devices.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="sec-current-pwd" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Current Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="sec-current-pwd"
                  type={showCurrent ? 'text' : 'password'}
                  value={securityForm.currentPassword}
                  onChange={(e) => setSecurityForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  aria-label={showCurrent ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    {showCurrent ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="sec-new-pwd" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                New Password <span className="text-red-600">*</span> (min 8 characters)
              </label>
              <div className="relative">
                <input
                  id="sec-new-pwd"
                  type={showNew ? 'text' : 'password'}
                  value={securityForm.newPassword}
                  onChange={(e) =>
                    setSecurityForm((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                      confirmPassword: e.target.value
                    }))
                  }
                  placeholder="Enter new password (min 8 characters)"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label={showNew ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    {showNew ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

              {securityForm.newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((lv) => (
                      <div
                        key={lv}
                        className={`h-1.5 rounded-full ${
                          strength.score >= lv ? strength.barColor : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Strength: <strong>{strength.label}</strong>
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[#282A3A]">
              <button
                type="submit"
                disabled={passwordSaving}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[12px] text-xs font-bold font-['Montserrat'] bg-[#0213B2] text-white hover:bg-[#0115BC] transition-all shadow-md cursor-pointer disabled:opacity-55"
              >
                {passwordSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-base">lock_reset</span>
                    <span>Update Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div
        className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm"
      >
        <div className="max-w-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
              Active Sessions Across Devices
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
              Revoke all active JWT sessions on other workshop computers, tablets, or browsers.
            </p>
          </div>
          <button
            type="button"
            disabled={loggingOutAll}
            onClick={onLogoutAllDevices}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[12px] border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-55"
          >
            <span className="material-symbols-outlined text-base">logout</span>
            <span>{loggingOutAll ? 'Signing out...' : 'Sign Out of All Devices'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
