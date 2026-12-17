import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { authApi, userApi, buildApi, adminApi } from '../services/api'
import ProfileSection from '../components/account/ProfileSection'
import SecuritySection from '../components/account/SecuritySection'
import SavedBuildsSection from '../components/account/SavedBuildsSection'
import TeamManagementSection from '../components/account/TeamManagementSection'
import PlanLimitsSection from '../components/account/PlanLimitsSection'
import { getEnglishApiError } from '../utils/authErrorMessages'

const ROLE_BADGE_MAP = {
  GARAGE_OWNER: {
    bg: 'bg-[#EEF2FF] dark:bg-[#1E293B]',
    border: 'border-[#0213B2]/30 dark:border-blue-900/40',
    text: 'text-[#0213B2] dark:text-[#60A5FA]',
    label: 'Garage Owner (B2B)'
  },
  LEAD_TECHNICIAN: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-300 dark:border-emerald-800',
    text: 'text-emerald-700 dark:text-emerald-400',
    label: 'Lead Technician'
  },
  STAFF: {
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    border: 'border-teal-300 dark:border-teal-800',
    text: 'text-teal-700 dark:text-teal-400',
    label: 'Workshop Staff'
  },
  ADMIN: {
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    border: 'border-purple-300 dark:border-purple-800',
    text: 'text-purple-700 dark:text-purple-400',
    label: 'Platform Admin'
  },
  GUEST: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-300 dark:border-amber-800',
    text: 'text-amber-700 dark:text-amber-400',
    label: 'Guest Viewer'
  }
}

export default function AccountPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    currentUser,
    role,
    workGroup,
    subscription,
    isReadOnly,
    updateCurrentUser,
    logout
  } = useAuth()

  const isOwner = role === 'GARAGE_OWNER'
  const isAdmin = role === 'ADMIN'
  const canAccessTeamTab = isOwner || isAdmin
  const canAccessPlanTab = isOwner

  const resolveInitialTab = () => {
    const requested = searchParams.get('tab')
    if (requested === 'team' && canAccessTeamTab) return 'team'
    if (requested === 'plan' && canAccessPlanTab) return 'plan'
    if (requested === 'security') return 'security'
    if (requested === 'builds') return 'builds'
    return 'profile'
  }

  const [activeTab, setActiveTab] = useState(resolveInitialTab)
  const [toast, setToast] = useState(null)

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    avatarUrl: ''
  })
  const [profileSaving, setProfileSaving] = useState(false)

  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [loggingOutAll, setLoggingOutAll] = useState(false)

  const [builds, setBuilds] = useState([])
  const [buildsLoading, setBuildsLoading] = useState(true)
  const [renamingCode, setRenamingCode] = useState(null)
  const [renameInput, setRenameInput] = useState('')

  const [teamUsers, setTeamUsers] = useState([])
  const [teamLoading, setTeamLoading] = useState(false)
  const [adminGarages, setAdminGarages] = useState([])
  const [selectedGarageFilter, setSelectedGarageFilter] = useState('')

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }, [])

  const selectTab = (tabKey) => {
    setActiveTab(tabKey)
    setSearchParams({ tab: tabKey }, { replace: true })
  }

  const loadTeamUsers = useCallback(
    async (garageFilterVal = selectedGarageFilter) => {
      if (!canAccessTeamTab) return
      setTeamLoading(true)
      try {
        const gId = isAdmin && garageFilterVal ? Number(garageFilterVal) : null
        const list = await authApi.getAllUsers(gId)
        setTeamUsers(Array.isArray(list) ? list : [])
      } catch (err) {
        showToast(getEnglishApiError(err, 'Failed to load staff list.'), 'error')
      } finally {
        setTeamLoading(false)
      }
    },
    [canAccessTeamTab, isAdmin, selectedGarageFilter, showToast]
  )

  useEffect(() => {
    if (isAdmin) {
      adminApi
        .listGarages()
        .then((list) => setAdminGarages(Array.isArray(list) ? list : []))
        .catch(() => setAdminGarages([]))
    }
  }, [isAdmin])

  useEffect(() => {
    const requested = searchParams.get('tab')
    if (requested === 'team' && canAccessTeamTab) {
      setActiveTab('team')
    } else if (requested === 'plan' && canAccessPlanTab) {
      setActiveTab('plan')
    } else if (requested === 'security') {
      setActiveTab('security')
    } else if (requested === 'builds') {
      setActiveTab('builds')
    } else if (!canAccessTeamTab && activeTab === 'team') {
      setActiveTab('profile')
    } else if (!canAccessPlanTab && activeTab === 'plan') {
      setActiveTab('profile')
    }
  }, [searchParams, canAccessTeamTab, canAccessPlanTab, activeTab])

  const loadMyBuilds = useCallback(async () => {
    setBuildsLoading(true)
    try {
      const data = await buildApi.getMyBuilds()
      setBuilds(Array.isArray(data) ? data : [])
    } catch {
      setBuilds([])
    } finally {
      setBuildsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        fullName: currentUser.fullName || '',
        phone: currentUser.phone || '',
        avatarUrl: currentUser.avatar || currentUser.avatarUrl || ''
      })
      void loadMyBuilds()
      if (canAccessTeamTab) {
        void loadTeamUsers()
      }
    }
  }, [currentUser, canAccessTeamTab, loadMyBuilds, loadTeamUsers])

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    if (!profileForm.fullName.trim()) {
      showToast('Full name is required.', 'error')
      return
    }
    setProfileSaving(true)
    try {
      const updated = await userApi.updateProfile({
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        avatarUrl: profileForm.avatarUrl.trim()
      })
      updateCurrentUser(updated)
      showToast('Profile information updated successfully!')
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to update profile.'), 'error')
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!securityForm.currentPassword) {
      showToast('Please enter your current password.', 'error')
      return
    }
    if (!securityForm.newPassword || securityForm.newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error')
      return
    }

    setPasswordSaving(true)
    try {
      const emailToPrefill = currentUser?.email || ''
      await userApi.changePassword({
        currentPassword: securityForm.currentPassword,
        newPassword: securityForm.newPassword,
        confirmPassword: securityForm.newPassword
      })
      setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      await logout()
      const q = new URLSearchParams({ reset: '1' })
      if (emailToPrefill) q.set('email', emailToPrefill)
      void navigate(`/login?${q.toString()}`, {
        replace: true,
        state: { email: emailToPrefill, passwordChanged: true }
      })
    } catch (err) {
      showToast(getEnglishApiError(err, 'Current password is incorrect.'), 'error')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleLogoutAllDevices = async () => {
    if (loggingOutAll) return
    setLoggingOutAll(true)
    try {
      const emailToPrefill = currentUser?.email || ''
      await userApi.logoutAllDevices()
      await logout()
      const q = new URLSearchParams()
      if (emailToPrefill) q.set('email', emailToPrefill)
      void navigate(`/login${q.toString() ? `?${q.toString()}` : ''}`, { replace: true })
    } catch (err) {
      showToast(getEnglishApiError(err, 'Could not sign out other devices.'), 'error')
    } finally {
      setLoggingOutAll(false)
    }
  }

  const handleInviteStaff = async (payload) => {
    try {
      const res = await authApi.inviteStaff(payload)
      if (res?.user) {
        setTeamUsers((prev) => [...prev, res.user])
      } else {
        await loadTeamUsers()
      }
      showToast(`Invitation sent to ${payload.email} (valid for 7 days).`)
      return res
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to send staff invitation.'), 'error')
      return { success: false }
    }
  }

  const handleResendInvite = async (invitationOrUserId) => {
    try {
      const res = await authApi.resendInvitation(invitationOrUserId, window.location.origin)
      if (res?.user) {
        setTeamUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)))
      }
      showToast('Resent a fresh invitation link (previous link invalidated).')
      return res
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to resend invitation.'), 'error')
      return null
    }
  }

  const handleCancelInvite = (invitationOrUserId, fullName) => {
    void authApi
      .cancelInvitation(invitationOrUserId)
      .then(() => {
        showToast(`Cancelled invitation for "${fullName}".`)
        void loadTeamUsers()
      })
      .catch((err) => {
        showToast(getEnglishApiError(err, 'Failed to cancel invitation.'), 'error')
      })
  }

  const handleUpdateStaffRole = (userId, nextRole, nextWorkGroup) => {
    void authApi
      .updateUserRole(userId, nextRole, nextWorkGroup)
      .then((updated) => {
        setTeamUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)))
        showToast(`Updated role/work group for ${updated.fullName}.`)
      })
      .catch((err) => {
        showToast(getEnglishApiError(err, 'Failed to update staff role.'), 'error')
      })
  }

  const handleLockStaffWithHandover = async (userId, handoverPayload) => {
    try {
      const updated = await authApi.updateUserStatus(userId, 'LOCKED', handoverPayload)
      setTeamUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)))
      showToast(`Locked ${updated.fullName} and revoked all active sessions.`)
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to lock staff account.'), 'error')
    }
  }

  const handleUnlockStaff = (userId) => {
    void authApi
      .updateUserStatus(userId, 'ACTIVE')
      .then((updated) => {
        setTeamUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)))
        showToast(`Unlocked account ${updated.fullName}.`)
      })
      .catch((err) => {
        showToast(getEnglishApiError(err, 'Failed to unlock staff account.'), 'error')
      })
  }

  const handleRemoveOrArchiveStaff = async (userId, handoverPayload) => {
    try {
      const res = await authApi.deleteOrArchiveUser(userId, handoverPayload)
      if (res?.action === 'ARCHIVED' && res?.user) {
        setTeamUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)))
        showToast('Staff member has related records and was archived (ARCHIVED).')
      } else {
        setTeamUsers((prev) => prev.filter((u) => u.id !== userId))
        showToast('Staff account permanently deleted.')
      }
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to delete/archive staff account.'), 'error')
    }
  }

  const handleSendResetLink = async (userId, email) => {
    try {
      const res = await authApi.sendStaffResetLink(userId, window.location.origin)
      showToast(`Password reset link sent to ${email}.`)
      return res
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to send password reset link.'), 'error')
      return null
    }
  }

  const handleAdminManualVerify = (userId) => {
    void adminApi
      .verifyUserEmailManually(userId)
      .then((updated) => {
        setTeamUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)))
        showToast(`Manually verified ${updated.fullName} and started 14-day trial!`)
      })
      .catch((err) => {
        showToast(getEnglishApiError(err, 'Manual verification failed.'), 'error')
      })
  }

  const handleDeleteBuild = async (shareCode, buildName) => {
    if (!window.confirm(`Permanently delete "${buildName}" (${shareCode})?`)) return
    try {
      await buildApi.delete(shareCode)
      setBuilds((prev) => prev.filter((b) => b.shareCode !== shareCode))
      showToast(`Build ${shareCode} removed.`)
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to delete build.'), 'error')
    }
  }

  const handleStartRename = (build) => {
    setRenamingCode(build.shareCode)
    setRenameInput(build.buildName || '')
  }

  const handleSaveRename = async (shareCode) => {
    if (!renameInput.trim()) return
    try {
      const updated = await buildApi.rename(shareCode, renameInput.trim())
      setBuilds((prev) =>
        prev.map((b) => (b.shareCode === shareCode ? { ...b, buildName: updated.buildName } : b))
      )
      setRenamingCode(null)
      showToast(`Renamed to "${updated.buildName}".`)
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to rename build.'), 'error')
    }
  }

  const handleForkBuild = async (shareCode) => {
    try {
      const forked = await buildApi.fork(shareCode)
      setBuilds((prev) => [forked, ...prev])
      showToast(`Duplicated into build ${forked.shareCode}.`)
    } catch (err) {
      showToast(getEnglishApiError(err, 'Failed to duplicate build.'), 'error')
    }
  }

  const handleCopyShare = (shareCode) => {
    const url = `${window.location.origin}/configurator?share=${shareCode}`
    void navigator.clipboard.writeText(url)
    showToast(`Share link copied (${shareCode}).`)
  }

  const currentBadge = ROLE_BADGE_MAP[role] || ROLE_BADGE_MAP.GUEST
  const workGroupLabel =
    workGroup === 'SALES' ? ' · Sales Group' : workGroup === 'TECHNICIAN' ? ' · Technician Group' : ''

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 bg-[#F3F5FA] dark:bg-[#0B0C10] text-[#111827] dark:text-[#F8FAFC] transition-colors duration-200">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-white border border-white/20 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#0213B2]'
          }`}
        >
          <span className="material-symbols-outlined text-base">
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6">
        <div
          className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm"
        >
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden flex items-center justify-center font-bold text-2xl shadow-md border-2 bg-gradient-to-br from-[#0213B2] to-[#0A26D9] text-white border-slate-200 dark:border-[#282A3A]">
                {currentUser?.avatar || profileForm.avatarUrl ? (
                  <img
                    src={profileForm.avatarUrl || currentUser?.avatar}
                    alt={currentUser?.fullName || 'Avatar'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none'
                    }}
                  />
                ) : (
                  <span>{currentUser?.fullName?.charAt(0) || 'V'}</span>
                )}
              </div>
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold font-['Montserrat'] text-[#111827] dark:text-[#F8FAFC]">
                    {currentUser?.fullName || currentUser?.username}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                    @{currentUser?.username} • {currentUser?.email}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold self-center sm:self-start border ${currentBadge.bg} ${currentBadge.border} ${currentBadge.text}`}
                >
                  <span className="material-symbols-outlined text-sm">verified_user</span>
                  <span>
                    {currentBadge.label}
                    {workGroupLabel}
                  </span>
                </div>
              </div>

              {currentUser?.garageName && (
                <div className="inline-flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <span className="material-symbols-outlined text-sm text-[#0213B2] dark:text-[#60A5FA]">
                    domain
                  </span>
                  <span>
                    Workshop:{' '}
                    <strong className="text-[#111827] dark:text-[#F8FAFC]">
                      {currentUser.garageName}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 mt-6 border-t border-slate-100 dark:border-[#282A3A] pt-4 overflow-x-auto">
            <button
              type="button"
              onClick={() => selectTab('profile')}
              className={`flex items-center gap-2 h-11 px-4 rounded-[12px] text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-[#0213B2] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B]'
              }`}
            >
              <span className="material-symbols-outlined text-base">person</span>
              <span>Personal Profile</span>
            </button>

            <button
              type="button"
              onClick={() => selectTab('security')}
              className={`flex items-center gap-2 h-11 px-4 rounded-[12px] text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'security'
                  ? 'bg-[#0213B2] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B]'
              }`}
            >
              <span className="material-symbols-outlined text-base">lock</span>
              <span>Security</span>
            </button>

            {canAccessTeamTab && (
              <button
                type="button"
                onClick={() => selectTab('team')}
                className={`flex items-center gap-2 h-11 px-4 rounded-[12px] text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'team'
                    ? 'bg-[#0213B2] text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                }`}
              >
                <span className="material-symbols-outlined text-base">group</span>
                <span>Staff</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    activeTab === 'team'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-[#1E293B] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {teamUsers.length}
                </span>
              </button>
            )}

            {canAccessPlanTab && (
              <button
                type="button"
                onClick={() => selectTab('plan')}
                className={`flex items-center gap-2 h-11 px-4 rounded-[12px] text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeTab === 'plan'
                    ? 'bg-[#0213B2] text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B]'
                }`}
              >
                <span className="material-symbols-outlined text-base">workspace_premium</span>
                <span>Plan &amp; Limits</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => selectTab('builds')}
              className={`flex items-center gap-2 h-11 px-4 rounded-[12px] text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'builds'
                  ? 'bg-[#0213B2] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E293B]'
              }`}
            >
              <span className="material-symbols-outlined text-base">directions_car</span>
              <span>Saved Builds ({builds.length})</span>
            </button>
          </div>
        </div>

        {activeTab === 'profile' && (
          <ProfileSection
            profileForm={profileForm}
            setProfileForm={setProfileForm}
            handleProfileSubmit={handleProfileSubmit}
            profileSaving={profileSaving}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'security' && (
          <SecuritySection
            securityForm={securityForm}
            setSecurityForm={setSecurityForm}
            handlePasswordSubmit={handlePasswordSubmit}
            passwordSaving={passwordSaving}
            onLogoutAllDevices={() => void handleLogoutAllDevices()}
            loggingOutAll={loggingOutAll}
          />
        )}

        {activeTab === 'team' && canAccessTeamTab && (
          <TeamManagementSection
            teamUsers={teamUsers}
            teamLoading={teamLoading}
            currentUser={currentUser}
            role={role}
            subscription={subscription}
            isReadOnly={isReadOnly}
            adminGarages={adminGarages}
            selectedGarageFilter={selectedGarageFilter}
            onChangeGarageFilter={(val) => {
              setSelectedGarageFilter(val)
              void loadTeamUsers(val)
            }}
            onInviteStaff={handleInviteStaff}
            onResendInvite={handleResendInvite}
            onCancelInvite={handleCancelInvite}
            onUpdateStaffRole={handleUpdateStaffRole}
            onLockStaffWithHandover={handleLockStaffWithHandover}
            onUnlockStaff={handleUnlockStaff}
            onRemoveOrArchiveStaff={handleRemoveOrArchiveStaff}
            onSendResetLink={handleSendResetLink}
            onAdminManualVerify={handleAdminManualVerify}
            onOpenPlanTab={() => selectTab('plan')}
          />
        )}

        {activeTab === 'plan' && canAccessPlanTab && (
          <PlanLimitsSection
            subscription={subscription}
            teamUsers={teamUsers}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'builds' && (
          <SavedBuildsSection
            builds={builds}
            buildsLoading={buildsLoading}
            renamingCode={renamingCode}
            renameInput={renameInput}
            setRenameInput={setRenameInput}
            setRenamingCode={setRenamingCode}
            handleSaveRename={handleSaveRename}
            handleStartRename={handleStartRename}
            handleDeleteBuild={handleDeleteBuild}
            handleForkBuild={handleForkBuild}
            handleCopyShare={handleCopyShare}
            navigate={navigate}
          />
        )}
      </div>
    </div>
  )
}
