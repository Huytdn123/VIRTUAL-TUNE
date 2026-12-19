import React from 'react'

export default function ProfileSection({
  profileForm,
  setProfileForm,
  handleProfileSubmit,
  profileSaving,
  currentUser
}) {
  const inputCls =
    'w-full h-12 px-4 rounded-[12px] bg-[#F8FAFC] dark:bg-[#1A1C26] border border-slate-300 dark:border-[#282A3A] text-[#111827] dark:text-[#F8FAFC] text-sm outline-none focus:border-[#0213B2] focus:ring-2 focus:ring-[#0213B2]/20 transition-colors'

  return (
    <div
      className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm"
    >
      <div className="max-w-2xl space-y-6">
        <div>
          <h2 className="text-lg font-bold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
            Personal Profile
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-1">
            Update your full name, contact phone, and avatar image visible within your workshop.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div>
            <label htmlFor="profile-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))}
              placeholder="Enter your full name"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Contact Phone
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="0901234567"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="profile-avatar" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Avatar Image URL
            </label>
            <input
              id="profile-avatar"
              type="url"
              value={profileForm.avatarUrl}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, avatarUrl: e.target.value }))}
              placeholder="https://images.unsplash.com/photo-..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Username (Immutable)
              </label>
              <input
                type="text"
                value={currentUser?.username || ''}
                disabled
                className="w-full h-12 px-4 rounded-[12px] bg-slate-100 dark:bg-[#1A1C26] border border-slate-200 dark:border-[#282A3A] text-slate-600 dark:text-slate-300 text-sm cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Verified Email
              </label>
              <input
                type="email"
                value={currentUser?.email || ''}
                disabled
                className="w-full h-12 px-4 rounded-[12px] bg-slate-100 dark:bg-[#1A1C26] border border-slate-200 dark:border-[#282A3A] text-slate-600 dark:text-slate-300 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-[#282A3A]">
            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[12px] text-xs font-bold font-['Montserrat'] bg-[#0213B2] text-white hover:bg-[#0115BC] transition-all shadow-md cursor-pointer disabled:opacity-55"
            >
              {profileSaving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">save</span>
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
