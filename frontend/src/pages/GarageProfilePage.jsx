import React, { useEffect, useRef, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { garageApi, resolveGarageAssetUrl } from '../services/api'
import BrandLivePreviewPanel from '../components/garage/BrandLivePreviewPanel'
import PlanUpgradeModal from '../components/garage/PlanUpgradeModal'
import LogoCropModal from '../components/garage/LogoCropModal'
import {
  DEFAULT_BRAND_PRIMARY,
  BRAND_COLOR_PRESETS,
  applyBrandThemeToDocument,
} from '../theme/brandTheme'

const DEFAULT_PRIMARY_COLOR = DEFAULT_BRAND_PRIMARY

const SUGGESTED_SERVICES = [
  'Body Modification & Carbon Aero',
  'Forged Wheels & Kinematic Fitment',
  'Big Brake Kit & Coilover Suspension',
  'Titanium Exhaust Systems',
  'Matte PPF Wrap & Ceramic Protection',
  'Laser Kinematic Alignment',
  'ECU Calibration & Track Telemetry',
]

function formatMaxSize(bytes) {
  if (!bytes) return '2 MB'
  if (bytes >= 1024 * 1024 && bytes % (1024 * 1024) === 0) {
    return `${bytes / (1024 * 1024)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function profileToFormState(data) {
  return {
    garageName: data?.garageName || '',
    displayName: data?.displayName || data?.garageName || '',
    address: data?.address || '',
    city: data?.city || '',
    phone: data?.phone || '',
    email: data?.email || '',
    website: data?.website || '',
    workingHours: data?.workingHours || '',
    description: data?.description || '',
    services: Array.isArray(data?.services) ? data.services : [],
    primaryColor: data?.primaryColor || DEFAULT_PRIMARY_COLOR,
    hidePlatformBrand: Boolean(data?.hidePlatformBrand),
  }
}

/**
 * GarageProfilePage - Real Workshop Profile (GP-01) & White-Label Brand Studio (WL-01..03).
 * Replaces static demo showcase with live backend configuration, PNG/JPG/SVG logo upload,
 * Starter color gating, Business platform-brand hiding, and real-time customer preview.
 */
export default function GarageProfilePage() {
  const { currentUser, updateGarageBranding } = useAuth()
  const fileInputRef = useRef(null)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(() => profileToFormState(null))
  const [plans, setPlans] = useState([])

  const [newServiceInput, setNewServiceInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [isDraggingLogo, setIsDraggingLogo] = useState(false)
  const [pendingLogoFile, setPendingLogoFile] = useState(null)

  const [logoError, setLogoError] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const [upgradeHighlight, setUpgradeHighlight] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')
    setLogoError('')
    setFeedback(null)
    setNewServiceInput('')
    setPendingLogoFile(null)

    Promise.all([
      garageApi.getProfile(),
      garageApi.getPlans().catch(() => []),
    ])
      .then(([profData, plansData]) => {
        if (!active) return
        setProfile(profData)
        setForm(profileToFormState(profData))
        setPlans(plansData)
        updateGarageBranding(profData)
      })
      .catch((err) => {
        if (!active) return
        const msg = err?.response?.data?.message || 'Unable to load workshop profile from server.'
        setLoadError(msg)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [currentUser?.id, currentUser?.garageId, currentUser?.role, updateGarageBranding])

  const subscription = profile?.subscription || null
  const canEdit = Boolean(profile?.canEdit)
  const colorAllowed = Boolean(subscription?.whiteLabelColor ?? true)
  const hideBrandAllowed = Boolean(subscription?.hidePlatformBrand)
  const logoMaxBytes = profile?.logoMaxBytes || 2 * 1024 * 1024

  const effectivePrimaryColor = colorAllowed ? form.primaryColor : DEFAULT_PRIMARY_COLOR
  const effectiveHideBrand = hideBrandAllowed && Boolean(form.hidePlatformBrand)

  useEffect(() => {
    if (!profile) return undefined
    applyBrandThemeToDocument(effectivePrimaryColor)
    return () => {
      const savedAllowed = Boolean(
        currentUser?.garage?.whiteLabelColorAllowed ?? currentUser?.subscription?.whiteLabelColor
      )
      const savedHex = (savedAllowed && currentUser?.garage?.primaryColor)
        ? currentUser.garage.primaryColor
        : DEFAULT_PRIMARY_COLOR
      applyBrandThemeToDocument(savedHex)
    }
  }, [profile, effectivePrimaryColor, currentUser?.garage?.whiteLabelColorAllowed, currentUser?.garage?.primaryColor, currentUser?.subscription?.whiteLabelColor])
  const isDirty = Boolean(
    profile && (
      JSON.stringify(form) !== JSON.stringify(profileToFormState(profile)) ||
      newServiceInput.trim().length > 0
    )
  )

  const openUpgradePrompt = (feature) => {
    setUpgradeHighlight(feature)
    setUpgradeModalOpen(true)
  }

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleAddService = (serviceLabel) => {
    if (!canEdit) return
    const trimmed = (serviceLabel ?? newServiceInput).trim()
    if (!trimmed) return
    if (form.services.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewServiceInput('')
      return
    }
    setForm((prev) => ({
      ...prev,
      services: [...prev.services.slice(0, 14), trimmed.slice(0, 80)],
    }))
    if (serviceLabel == null) setNewServiceInput('')
  }

  const handleRemoveService = (serviceLabel) => {
    if (!canEdit) return
    setForm((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s !== serviceLabel),
    }))
  }

  const handleLogoFileSelected = (file) => {
    if (!file || !canEdit) return
    setLogoError('')
    setFeedback(null)

    const fileName = (file.name || '').toLowerCase()
    const mime = (file.type || '').toLowerCase()
    const allowedExt = /\.(png|jpe?g|svg)$/i.test(fileName)
    const allowedMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'].includes(mime)
    if (!allowedExt && !allowedMime) {
      setLogoError('Unsupported format. Please select a valid PNG, JPG, or SVG image file.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    const isSvg = fileName.endsWith('.svg') || mime.includes('svg')
    if (isSvg && file.size > logoMaxBytes) {
      setLogoError(`Logo file is too large (${formatMaxSize(file.size)}). Maximum allowed is ${formatMaxSize(logoMaxBytes)}.`)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setPendingLogoFile(file)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleConfirmLogoUpload = async (fileToUpload) => {
    if (!fileToUpload || !canEdit) return
    if (fileToUpload.size > logoMaxBytes) {
      setLogoError(`Logo file is too large (${formatMaxSize(fileToUpload.size)}). Maximum allowed is ${formatMaxSize(logoMaxBytes)}.`)
      return
    }

    setUploadingLogo(true)
    setLogoError('')
    try {
      const updated = await garageApi.uploadLogo(fileToUpload)
      setProfile(updated)
      updateGarageBranding(updated)
      setPendingLogoFile(null)
      setFeedback({ type: 'success', message: 'Workshop logo cropped & uploaded across Navbar, 3D Studio & quotations.' })
    } catch (err) {
      const msg = err?.response?.data?.message || 'Logo upload failed. Please check file format and size.'
      setLogoError(msg)
      setPendingLogoFile(null)
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleResetToDefault = async () => {
    if (!profile || !canEdit) return
    setSaving(true)
    setLogoError('')
    setFeedback(null)
    try {
      if (profile.hasCustomLogo) {
        await garageApi.removeLogo()
      }
      const defaultName = (form.garageName || profile.garageName || '').trim()
      const payload = {
        garageName: defaultName,
        displayName: defaultName,
        address: (form.address || profile.address || '').trim(),
        city: (form.city || '').trim(),
        phone: (form.phone || profile.phone || '').trim(),
        email: (form.email || '').trim(),
        website: (form.website || '').trim(),
        workingHours: (form.workingHours || '').trim(),
        description: (form.description || '').trim(),
        services: form.services,
        primaryColor: DEFAULT_PRIMARY_COLOR,
        hidePlatformBrand: false,
      }
      const updated = await garageApi.updateProfile(payload)
      setProfile(updated)
      setForm(profileToFormState(updated))
      setNewServiceInput('')
      updateGarageBranding(updated)
      const gid = updated?.garageId || profile?.garageId || 'default'
      try {
        localStorage.removeItem(`vt_profile_saved_${gid}`)
        localStorage.setItem(`vt_profile_reset_${gid}`, '1')
        const savedDone = JSON.parse(localStorage.getItem(`vt_onboarding_done_${gid}`) || '[]')
        if (Array.isArray(savedDone)) {
          localStorage.setItem(`vt_onboarding_done_${gid}`, JSON.stringify(savedDone.filter((x) => x !== 'profile')))
        }
      } catch {
        // ignore storage errors
      }
      window.dispatchEvent(new Event('vt:garage-branding-updated'))
      setFeedback({
        type: 'success',
        message: `Workshop branding reset to platform defaults (${DEFAULT_PRIMARY_COLOR} & default emblem).`,
      })
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to reset branding to defaults.'
      setFeedback({ type: 'error', message: msg })
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveLogo = async () => {
    if (!canEdit) return
    setLogoError('')
    setUploadingLogo(true)
    try {
      const updated = await garageApi.removeLogo()
      setProfile(updated)
      updateGarageBranding(updated)
      setFeedback({ type: 'success', message: 'Workshop logo reset to default emblem.' })
    } catch (err) {
      setLogoError(err?.response?.data?.message || 'Unable to reset logo.')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canEdit) return
    setFeedback(null)

    if (!form.garageName.trim()) {
      setFeedback({ type: 'error', message: 'Workshop legal name is required.' })
      return
    }
    if (!form.address.trim() || !form.phone.trim()) {
      setFeedback({ type: 'error', message: 'Workshop street address and contact phone are required.' })
      return
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test((form.primaryColor || '').trim())) {
      setFeedback({ type: 'error', message: 'Brand primary color must be a valid 6-digit hex code (e.g. #0213B2).' })
      return
    }

    setSaving(true)
    try {
      const payload = {
        garageName: form.garageName.trim(),
        displayName: form.displayName.trim() || form.garageName.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        website: form.website.trim(),
        workingHours: form.workingHours.trim(),
        description: form.description.trim(),
        services: form.services,
        primaryColor: colorAllowed ? form.primaryColor.trim().toUpperCase() : DEFAULT_PRIMARY_COLOR,
        hidePlatformBrand: hideBrandAllowed ? Boolean(form.hidePlatformBrand) : false,
      }
      const updated = await garageApi.updateProfile(payload)
      setProfile(updated)
      setForm(profileToFormState(updated))
      updateGarageBranding(updated)
      const gid = updated?.garageId || profile?.garageId || 'default'
      try {
        localStorage.removeItem(`vt_profile_reset_${gid}`)
        localStorage.setItem(`vt_profile_saved_${gid}`, '1')
      } catch {
        // ignore storage errors
      }
      window.dispatchEvent(new Event('vt:garage-branding-updated'))
      setFeedback({ type: 'success', message: 'Workshop profile & white-label settings saved successfully.' })
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to save workshop profile.'
      setFeedback({ type: 'error', message: msg })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-[#F8FAFC] dark:bg-[#0B0C10] flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
            Loading Workshop Profile &amp; White-Label Settings...
          </p>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-[#F8FAFC] dark:bg-[#0B0C10] flex items-center justify-center p-6">
        <div
          data-preserve-white="true"
          className="max-w-md w-full rounded-2xl bg-white dark:bg-[#14151D] border border-rose-200 dark:border-rose-900 p-6 text-center space-y-3"
        >
          <h2 className="text-base font-extrabold text-rose-600 dark:text-rose-400">
            Workshop Profile Unavailable
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{loadError}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#0B0C10] text-[#1E293B] dark:text-[#F8FAFC] min-h-[calc(100vh-64px)] font-['Plus_Jakarta_Sans','Inter',sans-serif] transition-colors">
      {/* Header Banner */}
      <div className="border-b border-[#E2E8F0] dark:border-[#282A3A] bg-white dark:bg-[#14151D]" data-preserve-white="true">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-12 max-w-[140px] flex items-center justify-center shrink-0">
              <img
                src={resolveGarageAssetUrl(profile?.logoUrl)}
                crossOrigin="anonymous"
                alt={`${form.displayName || form.garageName} logo`}
                className="h-full w-auto max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#93C5FD]">
                  {profile?.garageCode}
                </span>
                {subscription && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                      subscription.readOnly
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-blue-50 text-[#2563EB] dark:bg-[#2563EB]/25 dark:text-[#93C5FD]'
                    }`}
                  >
                    {subscription.planName} • {subscription.effectiveStatus}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate mt-0.5">
                Workshop Profile &amp; White-Label Branding
              </h1>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                Configure customer-facing identity across 3D Studio, shared links, exported renders, and commercial quotations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openUpgradePrompt(null)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] hover:border-[#2563EB] text-xs font-bold transition-colors cursor-pointer"
            >
              View Plan Benefits
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8">
        {!canEdit && (
          <div className="mb-6 p-4 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-3">
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <span>
              {subscription?.readOnly
                ? 'Your subscription is currently expired or locked (read-only mode). Renew your plan to edit profile or white-label settings.'
                : 'Read-only view: Only the Garage Owner or Platform Admin can update workshop details and branding settings.'}
            </span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`mb-6 p-4 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
              feedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Configuration Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
            {/* Section 1: Workshop Information (GP-01) */}
            <section
              data-preserve-white="true"
              className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm p-6 space-y-5"
            >
              <div className="pb-3 border-b border-slate-200 dark:border-[#282A3A]">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
                  Workshop Identity
                </span>
                <h2 className="text-base font-extrabold mt-0.5">General Details &amp; Contact</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="garage-legal-name" className="block text-xs font-bold mb-1.5">
                    Legal Workshop Name *
                  </label>
                  <input
                    id="garage-legal-name"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={form.garageName}
                    onChange={(e) => handleFieldChange('garageName', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="garage-display-name" className="block text-xs font-bold mb-1.5">
                    White-Label Display Name
                  </label>
                  <input
                    id="garage-display-name"
                    type="text"
                    disabled={!canEdit}
                    placeholder={form.garageName || 'Public brand name'}
                    value={form.displayName}
                    onChange={(e) => handleFieldChange('displayName', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="garage-phone" className="block text-xs font-bold mb-1.5">
                    Hotline / Phone *
                  </label>
                  <input
                    id="garage-phone"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={form.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="garage-email" className="block text-xs font-bold mb-1.5">
                    Business Email
                  </label>
                  <input
                    id="garage-email"
                    type="email"
                    disabled={!canEdit}
                    value={form.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="garage-address" className="block text-xs font-bold mb-1.5">
                    Street Address *
                  </label>
                  <input
                    id="garage-address"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={form.address}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="garage-city" className="block text-xs font-bold mb-1.5">
                    City / Province
                  </label>
                  <input
                    id="garage-city"
                    type="text"
                    disabled={!canEdit}
                    value={form.city}
                    onChange={(e) => handleFieldChange('city', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="garage-hours" className="block text-xs font-bold mb-1.5">
                    Working Hours
                  </label>
                  <input
                    id="garage-hours"
                    type="text"
                    disabled={!canEdit}
                    placeholder="Mon - Sat · 08:30 - 18:30"
                    value={form.workingHours}
                    onChange={(e) => handleFieldChange('workingHours', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="garage-website" className="block text-xs font-bold mb-1.5">
                    Website / Social Portfolio
                  </label>
                  <input
                    id="garage-website"
                    type="text"
                    disabled={!canEdit}
                    placeholder="https://your-workshop.vn"
                    value={form.website}
                    onChange={(e) => handleFieldChange('website', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="garage-description" className="block text-xs font-bold mb-1.5">
                    Workshop Summary
                  </label>
                  <textarea
                    id="garage-description"
                    rows={2}
                    disabled={!canEdit}
                    placeholder="Brief description of your workshop specialties and quality standards..."
                    value={form.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Workshop Services (GP-01) */}
            <section
              data-preserve-white="true"
              className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm p-6 space-y-4"
            >
              <div className="pb-3 border-b border-slate-200 dark:border-[#282A3A]">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
                  Capabilities
                </span>
                <h2 className="text-base font-extrabold mt-0.5">Workshop Services</h2>
              </div>

              {form.services.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {form.services.map((srv) => (
                    <span
                      key={srv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-[#2563EB]/20 text-[#1E40AF] dark:text-[#93C5FD] border border-blue-200 dark:border-[#2563EB]/40"
                    >
                      <span>{srv}</span>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveService(srv)}
                          className="w-4 h-4 rounded-full hover:bg-blue-200 dark:hover:bg-[#2563EB]/40 flex items-center justify-center font-bold cursor-pointer"
                          aria-label={`Remove ${srv}`}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  No services added yet. Add services below to highlight workshop specializations.
                </p>
              )}

              {canEdit && (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newServiceInput}
                      onChange={(e) => setNewServiceInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddService()
                        }
                      }}
                      placeholder="Add custom service (e.g. Custom Carbon Exhaust)..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddService()}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      Add Service
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] block">
                      Quick Add Suggestions:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_SERVICES.filter(
                        (s) => !form.services.some((existing) => existing.toLowerCase() === s.toLowerCase())
                      ).map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => handleAddService(suggestion)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] hover:border-[#2563EB] text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] transition-colors cursor-pointer"
                        >
                          + {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* Section 3: White-Label Branding (WL-01 -> WL-03) */}
            <section
              data-preserve-white="true"
              className="rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-sm p-6 space-y-6"
            >
              <div className="pb-3 border-b border-slate-200 dark:border-[#282A3A]">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
                  White-Label Customization
                </span>
                <h2 className="text-base font-extrabold mt-0.5">Logo, Theme Color &amp; Attribution</h2>
              </div>

              {/* WL-01 Logo Upload */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold">
                    Workshop Logo
                  </label>
                  <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                    PNG / JPG / SVG • Max {formatMaxSize(logoMaxBytes)}
                  </span>
                </div>

                <div
                  onDragOver={(e) => {
                    if (!canEdit) return
                    e.preventDefault()
                    setIsDraggingLogo(true)
                  }}
                  onDragLeave={() => setIsDraggingLogo(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingLogo(false)
                    if (!canEdit) return
                    const file = e.dataTransfer?.files?.[0]
                    if (file) void handleLogoFileSelected(file)
                  }}
                  className={`rounded-xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center gap-4 transition-colors ${
                    isDraggingLogo
                      ? 'border-[#2563EB] bg-blue-50/50 dark:bg-[#2563EB]/10'
                      : 'border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28]'
                  }`}
                >
                  <div className="h-14 w-28 flex items-center justify-center shrink-0">
                    <img
                      src={resolveGarageAssetUrl(profile?.logoUrl)}
                      crossOrigin="anonymous"
                      alt="Current workshop logo"
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-xs font-bold">
                      {profile?.hasCustomLogo ? 'Custom workshop logo active' : 'Using default platform emblem'}
                    </p>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                      Displayed in 3D Studio, shared links, exported PNG renders, and customer quotes.
                    </p>
                    {canEdit && (
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) void handleLogoFileSelected(file)
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingLogo}
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                        </button>
                        {profile?.hasCustomLogo && (
                          <button
                            type="button"
                            disabled={uploadingLogo}
                            onClick={() => void handleRemoveLogo()}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#282A3A] bg-white dark:bg-[#14151D] text-xs font-semibold hover:border-rose-400 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            Reset Default
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {logoError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{logoError}</p>
                )}
              </div>

              {/* WL-02 Primary Brand Color (Locked on Starter) */}
              <div className="pt-4 border-t border-slate-200 dark:border-[#282A3A] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <label htmlFor="brand-color-hex" className="text-xs font-bold block">
                      Primary Brand Color
                    </label>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      Applied to top navigation bar, customer-facing shared 3D links, and commercial quotation headers.
                    </p>
                  </div>
                  {!colorAllowed && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-mono font-bold uppercase">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <rect x="5" y="11" width="14" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 018 0v4" />
                      </svg>
                      <span>Starter Locked</span>
                    </span>
                  )}
                </div>

                <div className={`space-y-3 ${!colorAllowed ? 'opacity-65' : ''}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="color"
                      aria-label="Pick brand primary color"
                      disabled={!canEdit || !colorAllowed}
                      value={/^#[0-9A-Fa-f]{6}$/.test(form.primaryColor) ? form.primaryColor : DEFAULT_PRIMARY_COLOR}
                      onChange={(e) => handleFieldChange('primaryColor', e.target.value.toUpperCase())}
                      className="w-11 h-10 rounded-lg border border-slate-300 dark:border-[#282A3A] bg-transparent cursor-pointer disabled:cursor-not-allowed"
                    />
                    <input
                      id="brand-color-hex"
                      type="text"
                      disabled={!canEdit || !colorAllowed}
                      value={form.primaryColor}
                      onChange={(e) => handleFieldChange('primaryColor', e.target.value.toUpperCase())}
                      className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#2563EB] disabled:cursor-not-allowed"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {BRAND_COLOR_PRESETS.map((preset) => {
                        const selected = (form.primaryColor || '').toUpperCase() === preset.hex
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            title={preset.label}
                            disabled={!canEdit || !colorAllowed}
                            onClick={() => handleFieldChange('primaryColor', preset.hex)}
                            className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer disabled:cursor-not-allowed ${
                              selected ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent hover:scale-105'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                          />
                        )
                      })}
                    </div>
                  </div>
                </div>

                {!colorAllowed && (
                  <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-amber-950 dark:text-amber-200">
                      <strong>Custom brand color requires Pro or Business</strong>
                      <span className="block text-[11px] opacity-85">
                        Starter tier stays on default Studio Cobalt ({DEFAULT_PRIMARY_COLOR}).
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openUpgradePrompt('color')}
                      className="px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
                    >
                      Upgrade to Pro →
                    </button>
                  </div>
                )}
              </div>

              {/* WL-03 Hide Platform Branding (Business Only) */}
              <div className="pt-4 border-t border-slate-200 dark:border-[#282A3A] space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold">Hide VIRTUAL TUNE Branding</span>
                      {!hideBrandAllowed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 text-[10px] font-mono font-bold uppercase">
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <rect x="5" y="11" width="14" height="10" rx="2" />
                            <path d="M8 11V7a4 4 0 018 0v4" />
                          </svg>
                          <span>Business Exclusive</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                      Remove &ldquo;Powered by VIRTUAL TUNE&rdquo; badges on public shared 3D links, exported snapshots, and customer quotations.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={effectiveHideBrand}
                    disabled={!canEdit || !hideBrandAllowed}
                    onClick={() => handleFieldChange('hidePlatformBrand', !form.hidePlatformBrand)}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                      !canEdit || !hideBrandAllowed ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    } ${effectiveHideBrand ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'}`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                        effectiveHideBrand ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {!hideBrandAllowed && (
                  <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-[#1E293B] dark:text-slate-200">
                      <strong>Go 100% White-Label on Business (1,490,000 VND/mo)</strong>
                      <span className="block text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Unlimited team seats, service bays, saved 3D builds, and full platform-brand removal.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openUpgradePrompt('hideBrand')}
                      className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
                    >
                      Upgrade to Business →
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Save Actions */}
            {canEdit && (
              <div className="space-y-3 pt-2">
                {feedback && (
                  <div
                    role="status"
                    className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
                      feedback.type === 'error'
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <span>{feedback.message}</span>
                    <button
                      type="button"
                      onClick={() => setFeedback(null)}
                      className="text-current opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                    {isDirty ? 'Unsaved edits ready to save or discard' : 'All profile changes saved'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={saving || uploadingLogo}
                      onClick={() => void handleResetToDefault()}
                      className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#282A3A] bg-white dark:bg-[#14151D] text-xs font-bold hover:border-slate-400 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Reset to Default
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold uppercase tracking-wider shadow-md transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {saving ? 'Saving Profile...' : 'Save Workshop Profile'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>

          {/* Right Column: Live White-Label Preview & Telemetry */}
          <div className="lg:col-span-5">
            <BrandLivePreviewPanel
              form={form}
              profile={profile}
              subscription={subscription}
              effectivePrimaryColor={effectivePrimaryColor}
              effectiveHideBrand={effectiveHideBrand}
              onOpenUpgradeModal={openUpgradePrompt}
            />
          </div>
        </div>
      </div>

      <PlanUpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        plans={plans}
        currentPlanCode={subscription?.planCode}
        highlightFeature={upgradeHighlight}
      />

      <LogoCropModal
        file={pendingLogoFile}
        maxBytes={logoMaxBytes}
        navPreviewColor={effectivePrimaryColor}
        uploading={uploadingLogo}
        onCancel={() => setPendingLogoFile(null)}
        onConfirmUpload={handleConfirmLogoUpload}
      />
    </div>
  )
}
