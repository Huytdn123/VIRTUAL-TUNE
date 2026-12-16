import React from 'react'
import { BRAKE_DISC_PRESETS } from '../CarScene3D'

const CALIPER_SWATCHES = [
  { hex: '#DC2626', name: 'Brembo Red' },
  { hex: '#0284C7', name: 'BMW M Blue' },
  { hex: '#EAB308', name: 'Racing Yellow' },
  { hex: '#EA580C', name: 'Track Orange' },
  { hex: '#CA8A04', name: 'Ceramic Gold' },
  { hex: '#10B981', name: 'Acid Green' },
  { hex: '#18181B', name: 'Stealth Black' },
]

const DISC_SHORT_LABELS = {
  OEM: 'OEM Steel',
  SLOTTED: 'Slotted Track',
  CARBON_CERAMIC: 'Carbon Ceramic',
}

function resolveHardwareImage(hw, rawName) {
  if (hw.imageUrl && !hw.imageUrl.includes('hero-car')) return hw.imageUrl
  const category = hw.category || ''
  if (/akrapov/i.test(rawName) || /exhaust/i.test(category) || hw.sku === 'AKR-EVO-TITAN-992') {
    return '/images/akrapovic-evolution-line.jpg'
  }
  if (/kw/i.test(rawName) || /coilover|suspension/i.test(category) || hw.sku === 'KW-35271842-V4CS') {
    return '/images/kw-v4-clubsport.jpg'
  }
  if (/brembo/i.test(rawName) || /brake/i.test(category) || hw.sku === 'BRM-1N1.9042A2') {
    return '/images/brembo-gt-brake-kit.jpg'
  }
  return '/images/vorsteiner-carbon-aero.jpg'
}

function resolveHardwareShortName(rawName) {
  if (/akrapov/i.test(rawName)) return 'Akrapovič Evolution Line Titanium Exhaust'
  if (/kw/i.test(rawName)) return 'KW Suspensions V4 Clubsport Coilovers'
  if (/brembo/i.test(rawName)) return 'Brembo GT-S 6-Piston Big Brake Kit'
  return rawName
}

function resolveHardwareCategory(category) {
  const value = category || ''
  if (/exhaust/i.test(value)) return 'Exhaust System'
  if (/coilover|suspension/i.test(value)) return 'Coilovers'
  if (/brake/i.test(value)) return 'Brake Kit'
  return value
}

function resolveHardwarePriceUsd(hw) {
  if (hw.priceUsd) return hw.priceUsd
  if (hw.priceVnd) return Math.round(hw.priceVnd / 25000)
  return 1800
}

/**
 * PerformanceHardwareSelector - Image-First 2D Visual Product Cards + Live 3D Brakes & Stance Controls (Group 4)
 * Controls Exhaust, Suspension, Brakes add-on options AND real-time Caliper Paint, Rotor Type, Ride Height & Wheel Spacer
 */
export default function PerformanceHardwareSelector({
  partsCatalog = [],
  selectedParts = [],
  onToggleHardware,
  caliperColor = '#DC2626',
  onCaliperColorChange,
  brakeDiscStyle = 'OEM',
  onBrakeDiscStyleChange,
  rideHeightMm = 0,
  onRideHeightChange,
  wheelOffsetMm = 0,
  onWheelOffsetChange,
  isDark = true,
}) {
  const hardwareItems = partsCatalog
    .filter(
      p =>
        !p.category?.toLowerCase().includes('wheel') &&
        !p.category?.toLowerCase().includes('aero') &&
        !p.category?.toLowerCase().includes('spoiler') &&
        p.sku !== 'VOR-CF-AERO-992' &&
        p.sku !== 'CARB-AERO-F458'
    )
    .slice(0, 4)

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-sm text-[#6091C3]">tune</span>
          <h4 className={`text-xs font-['Montserrat'] font-bold uppercase tracking-wider ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            4. Performance & Hardware
          </h4>
        </div>
        <span className={`text-[10px] font-mono ${isDark ? 'text-white/50' : 'text-slate-500'}`}>
          Exhaust · Suspension · Brakes
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {hardwareItems.map(hw => {
          const isChecked = selectedParts.some(p => (p.partId || p.id) === (hw.partId || hw.id))
          const rawName = hw.name || hw.partName || ''
          const imgUrl = resolveHardwareImage(hw, rawName)
          const shortName = resolveHardwareShortName(rawName)
          const shortCat = resolveHardwareCategory(hw.category)
          const priceUsd = resolveHardwarePriceUsd(hw)

          return (
            <button
              type="button"
              key={hw.sku || hw.id}
              onClick={() => onToggleHardware?.(hw)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                isChecked
                  ? isDark
                    ? 'border-2 border-[#3B82F6] bg-[#0213B2]/25 ring-2 ring-[#3B82F6]/50 shadow-lg shadow-[#0213B2]/15'
                    : 'border-2 border-[#0213B2] bg-blue-50/95 ring-2 ring-[#0213B2]/30 shadow-md'
                  : isDark
                    ? 'border border-white/15 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                    : 'border-2 border-slate-300/90 bg-white hover:border-slate-400 hover:bg-slate-50/80 shadow-xs'
              }`}
            >
              {/* 2D Product Thumbnail */}
              <div
                data-preserve-white="true"
                className={`w-[72px] h-[72px] rounded-lg border-2 p-1 flex items-center justify-center shrink-0 overflow-hidden ${
                  isDark ? 'bg-black/50 border-white/15' : 'bg-white border-slate-300 shadow-2xs'
                }`}
              >
                <img
                  src={imgUrl}
                  alt={shortName}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <span className={`text-[10px] font-mono uppercase font-black tracking-wider ${
                    isDark ? 'text-[#6091C3]' : 'text-[#0213B2]'
                  }`}>
                    {hw.brand || 'PERFORMANCE'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[8.5px] font-mono font-bold bg-[#DCFCE7]/20 text-[#16A34A] border border-[#16A34A]/30">
                    Verified Fit
                  </span>
                </div>
                <span className="block text-xs font-['Montserrat'] font-bold text-white leading-snug truncate" title={rawName}>
                  {shortName}
                </span>
                <span className="block text-[9.5px] text-white/40 font-mono mt-0.5 truncate">
                  {shortCat} · Track Engineered
                </span>
                <div className="mt-1 flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${isChecked ? 'text-[#6091C3]' : 'text-white/80'}`}>
                    +${priceUsd.toLocaleString()} USD
                  </span>
                </div>
              </div>

              {/* Checkbox State */}
              <div className="shrink-0 pl-0.5">
                <span className={`material-symbols-outlined text-xl ${
                  isChecked
                    ? isDark ? 'text-[#6091C3]' : 'text-[#0213B2]'
                    : isDark ? 'text-white/20' : 'text-slate-400'
                }`}>
                  {isChecked ? 'check_box' : 'check_box_outline_blank'}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Live 3DTuning-Style Brake & Stance Controls */}
      {(onCaliperColorChange || onBrakeDiscStyleChange || onRideHeightChange || onWheelOffsetChange) && (
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-3 mt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-xs text-[#6091C3]">disc_full</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-white/80">
                Brakes & Stance Live Tuning
              </span>
            </div>
            {(rideHeightMm !== 0 || wheelOffsetMm !== 0 || brakeDiscStyle !== 'OEM') && (
              <button
                type="button"
                onClick={() => {
                  onRideHeightChange?.(0)
                  onWheelOffsetChange?.(0)
                  onBrakeDiscStyleChange?.('OEM')
                }}
                className="text-[9px] font-mono text-[#6091C3] hover:text-white cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Brake Caliper Swatches */}
          {onCaliperColorChange && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9.5px] font-mono uppercase tracking-wider text-white/50">
                  Brake Calipers
                </span>
                <span className="text-[9.5px] font-mono text-white/75 font-semibold">
                  {CALIPER_SWATCHES.find(c => c.hex.toLowerCase() === caliperColor?.toLowerCase())?.name || caliperColor}
                </span>
              </div>
              <div className="flex gap-1.5">
                {CALIPER_SWATCHES.map(swatch => {
                  const isActive = caliperColor?.toLowerCase() === swatch.hex.toLowerCase()
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      onClick={() => onCaliperColorChange(swatch.hex)}
                      className={`flex-1 h-6 rounded-md transition-all cursor-pointer ${
                        isActive
                          ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0f0f16] scale-105'
                          : 'ring-1 ring-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  )
                })}
              </div>
            </div>
          )}

          {/* Brake Disc / Rotor Selector */}
          {onBrakeDiscStyleChange && (
            <div>
              <span className="text-[9.5px] font-mono uppercase tracking-wider text-white/50 block mb-1.5">
                Brake Disc / Rotor Spec
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.values(BRAKE_DISC_PRESETS).map(disc => {
                  const isActive = brakeDiscStyle === disc.id
                  const shortLabel = DISC_SHORT_LABELS[disc.id] || 'Carbon Ceramic'
                  return (
                    <button
                      key={disc.id}
                      type="button"
                      onClick={() => onBrakeDiscStyleChange(disc.id)}
                      className={`py-1.5 px-1.5 rounded-lg text-[9.5px] font-bold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0213B2]/25 border-[#6091C3] text-white'
                          : 'bg-black/30 border-white/10 text-white/55 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Suspension Ride Height Drop & Wheel Spacer Sliders */}
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            {onRideHeightChange && (
              <div>
                <div className="flex items-center justify-between text-[9.5px] font-mono mb-1">
                  <span className="text-white/50">Ride Drop</span>
                  <span className="text-white font-bold">{rideHeightMm} mm</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={0}
                  step={5}
                  value={rideHeightMm}
                  onChange={e => onRideHeightChange(Number(e.target.value))}
                  className="w-full accent-[#6091C3] cursor-pointer h-1.5 bg-white/10 rounded-lg"
                />
              </div>
            )}

            {onWheelOffsetChange && (
              <div>
                <div className="flex items-center justify-between text-[9.5px] font-mono mb-1">
                  <span className="text-white/50">Spacer Offset</span>
                  <span className="text-white font-bold">+{wheelOffsetMm} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={2}
                  value={wheelOffsetMm}
                  onChange={e => onWheelOffsetChange(Number(e.target.value))}
                  className="w-full accent-[#6091C3] cursor-pointer h-1.5 bg-white/10 rounded-lg"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
