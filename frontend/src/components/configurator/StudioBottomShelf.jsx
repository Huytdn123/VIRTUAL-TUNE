import React, { useRef } from 'react'
import { WHEEL_FINISH_PRESETS, BRAKE_DISC_PRESETS, STUDIO_THEMES, resolveWheelFinishPreset } from '../CarScene3D'

const PAINT_FINISHES = ['Gloss', 'Metallic', 'Pearl', 'Satin', 'Matte']

const CALIPER_SWATCHES = [
  { hex: '#DC2626', name: 'Brembo Red' },
  { hex: '#0284C7', name: 'BMW M Blue' },
  { hex: '#EAB308', name: 'Racing Yellow' },
  { hex: '#EA580C', name: 'Track Orange' },
  { hex: '#CA8A04', name: 'Ceramic Gold' },
  { hex: '#10B981', name: 'Acid Green' },
  { hex: '#18181B', name: 'Stealth Black' },
]

const STANCE_PRESETS = [
  { id: 'stock', label: 'OEM Stock', drop: 0, offset: 0 },
  { id: 'street', label: 'Street Flush', drop: -20, offset: 8 },
  { id: 'track', label: 'Track Stance', drop: -35, offset: 16 },
]

const PAINT_ZONES = [
  { id: 'body', label: 'Body' },
  { id: 'rim', label: 'Wheel Rims' },
  { id: 'interior', label: 'Interior' },
  { id: 'glass', label: 'Glass' },
]

const DISC_LABELS = {
  OEM: 'OEM Rotor',
  SLOTTED: 'Slotted Track',
  CARBON_CERAMIC: 'Carbon Ceramic',
}

const BRAKE_SUB_LABELS = {
  CARBON_CERAMIC: 'Ceramic Rotor',
  SLOTTED: 'Slotted Rotor',
  OEM: 'OEM Rotor',
}

function resolveWheelPcd(wheel, fallbackPcd) {
  const text = `${wheel.sku || ''} ${wheel.specifications || ''}`.toLowerCase()
  if (text.includes('5x120')) return '5x120'
  if (text.includes('5x112')) return '5x112'
  if (text.includes('5x114.3')) return '5x114.3'
  if (text.includes('5x130')) return '5x130'
  return fallbackPcd
}

function resolveWheelSubLabel(selectedWheel) {
  if (!selectedWheel) return 'Factory OEM'
  if (selectedWheel.includes('BBS-CHR')) return 'BBS CH-R 19"'
  if (selectedWheel.includes('BBS-FIR')) return 'BBS FI-R'
  if (selectedWheel.includes('TE37')) return 'TE37 Ultra'
  return 'WORK VS-XX'
}

function resolveSpoilerSubLabel(selectedSpoiler) {
  if (!selectedSpoiler) return 'Clean Decklid'
  return /ducktail/i.test(selectedSpoiler) ? 'M-Perf Ducktail' : 'GT Wing'
}

function resolveShelfTitle(activeDock, activePartCategory, categories) {
  if (activeDock === 'paint') return 'Paint & Material Studio'
  if (activeDock === 'stance') return 'Brakes, Suspension & Stance'
  if (activeDock === 'scene') return 'Showroom & Environment'
  if (!activePartCategory) return 'Exterior & Performance Parts'
  const catLabel = categories.find(c => c.id === activePartCategory)?.label || activePartCategory
  return `Parts › ${catLabel}`
}

function isSpoilerMatch(wingSku, selectedSpoiler) {
  if (!selectedSpoiler) return false
  if (selectedSpoiler === wingSku) return true
  return wingSku === 'GEN-GTWING-F458' && selectedSpoiler === 'big-country-labs-style-wing'
}

function OemWheelThumb({ rimColor = '#CCCCCC' }) {
  const strokeHex = rimColor || '#CCCCCC'
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full p-1" aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="#0b0c12" stroke="#334155" strokeWidth="3.5" />
      <circle cx="32" cy="32" r="21" fill="none" stroke={strokeHex} strokeWidth="2.6" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 32 32)`}>
          <line x1="29.5" y1="32" x2="26.5" y2="11.5" stroke={strokeHex} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="34.5" y1="32" x2="37.5" y2="11.5" stroke={strokeHex} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="32" cy="32" r="6" fill="#18181b" stroke={strokeHex} strokeWidth="2" />
      <circle cx="32" cy="32" r="2.2" fill="#eab308" />
    </svg>
  )
}

function getShelfPalette(isLight) {
  if (isLight) {
    return {
      panelBg: 'rgba(255, 255, 255, 0.96)',
      shellClass: 'border-slate-300 text-slate-900 shadow-[0_-12px_36px_rgba(15,23,42,0.12)]',
      headerClass: 'border-slate-200',
      titleText: 'text-slate-950',
      labelText: 'text-slate-600',
      bodyText: 'text-slate-900',
      accentText: 'text-[#0213B2]',
      emeraldText: 'text-emerald-700',
      amberText: 'text-amber-700',
      divider: 'border-slate-300',
      infoBox: 'bg-slate-100 border-slate-300 text-slate-900',
      zoneWrap: 'bg-slate-100 border-slate-300',
      zoneIdle: 'text-slate-700 hover:text-slate-950',
      cardIdle: 'bg-slate-100/90 border-slate-300 text-slate-900 hover:bg-slate-200/80 hover:border-slate-400',
      cardActive: 'bg-[#E8EDFF] border-[#0213B2] ring-1 ring-[#0213B2]/35 text-slate-950',
      thumbBox: 'bg-white border-slate-300',
      thumbDarkBox: 'bg-slate-900 border-slate-300',
      iconBtn: 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 border border-slate-300',
      swatchRingOffset: 'ring-offset-white',
      swatchIdleBorder: 'border-slate-400 ring-1 ring-slate-400',
      activeRingColor: 'ring-[#0213B2]',
      backBtn: 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 hover:text-slate-950',
      emptyIcon: 'text-slate-500',
      discBorder: 'border-slate-500',
      chipIdle: 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950',
      pillActive: 'bg-[#0213B2] border-[#0213B2] text-white shadow-md',
      trackBg: 'bg-slate-300',
    }
  }
  return {
    panelBg: 'rgba(13, 15, 24, 0.95)',
    shellClass: 'border-white/20 text-white shadow-[0_-12px_40px_rgba(0,0,0,0.65)]',
    headerClass: 'border-white/15',
    titleText: 'text-white',
    labelText: 'text-slate-300',
    bodyText: 'text-white',
    accentText: 'text-[#93C5FD]',
    emeraldText: 'text-emerald-400',
    amberText: 'text-amber-300',
    divider: 'border-white/15',
    infoBox: 'bg-white/[0.06] border-white/15 text-white',
    zoneWrap: 'bg-white/[0.06] border-white/15',
    zoneIdle: 'text-slate-300 hover:text-white',
    cardIdle: 'bg-white/[0.05] border-white/15 text-slate-100 hover:bg-white/[0.09] hover:border-white/30',
    cardActive: 'bg-[#0213B2]/30 border-[#60A5FA] ring-1 ring-[#60A5FA]/50 text-white',
    thumbBox: 'bg-black/50 border-white/15',
    thumbDarkBox: 'bg-black/60 border-white/15',
    iconBtn: 'bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-transparent',
    swatchRingOffset: 'ring-offset-[#0d0f18]',
    swatchIdleBorder: 'border-white/35 ring-1 ring-white/25',
    activeRingColor: 'ring-white',
    backBtn: 'bg-white/[0.07] hover:bg-white/[0.14] border-white/20 text-slate-100 hover:text-white',
    emptyIcon: 'text-slate-400',
    discBorder: 'border-white/45',
    chipIdle: 'bg-white/[0.05] border-white/15 text-slate-200 hover:text-white',
    pillActive: 'bg-[#0213B2] border-[#6091C3] text-white shadow-md',
    trackBg: 'bg-white/20',
  }
}

function WheelMicroControls({ wheelFinish, rimColor, onWheelFinishChange, wheelOffsetMm, onWheelOffsetChange, pal }) {
  const activePreset = resolveWheelFinishPreset(wheelFinish, rimColor)
  return (
    <div className={`hidden md:flex items-center gap-2 pl-2 border-l ${pal.divider}`}>
      <span className={`text-[9.5px] font-mono uppercase ${pal.labelText}`}>Finish:</span>
      <div className="flex items-center gap-1">
        {Object.values(WHEEL_FINISH_PRESETS).map(preset => {
          const isActive = (rimColor && rimColor.toLowerCase() === preset.hex.toLowerCase()) || activePreset.id === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.name}
              onClick={() => onWheelFinishChange?.(preset.id)}
              className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                isActive ? `ring-2 ring-[#6091C3] scale-110 ${pal.swatchIdleBorder}` : `${pal.swatchIdleBorder} hover:scale-105`
              }`}
              style={{ backgroundColor: preset.hex }}
            />
          )
        })}
      </div>
      <span className={`text-[9.5px] font-mono uppercase ml-1 ${pal.labelText}`}>Offset:</span>
      <div className={`flex items-center gap-1 rounded-md px-1 py-0.5 border text-[10px] font-mono ${pal.infoBox}`}>
        <button
          type="button"
          onClick={() => onWheelOffsetChange?.(Math.max(0, (wheelOffsetMm || 0) - 4))}
          className={`px-1 cursor-pointer ${pal.zoneIdle}`}
        >
          −
        </button>
        <span className={`min-w-[36px] text-center font-bold ${pal.accentText}`}>+{wheelOffsetMm || 0}mm</span>
        <button
          type="button"
          onClick={() => onWheelOffsetChange?.(Math.min(20, (wheelOffsetMm || 0) + 4))}
          className={`px-1 cursor-pointer ${pal.zoneIdle}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

function PaintBodyStrip({ bodyColors, bodyColor, bodyFinish, selectedBody, onBodyColorChange, onBodyFinishChange, onCustomBodyColorChange, pal }) {
  return (
    <>
      <div className={`px-3 py-2 rounded-xl border shrink-0 min-w-[130px] ${pal.infoBox}`}>
        <span className={`text-[9px] font-mono uppercase block ${pal.labelText}`}>Selected Paint</span>
        <span className={`text-xs font-bold block truncate ${pal.bodyText}`}>{selectedBody?.name || 'Custom'}</span>
        <span className={`text-[10px] font-mono ${pal.accentText}`}>{bodyFinish} · {bodyColor}</span>
      </div>

      <div className={`flex items-center gap-2 shrink-0 pr-2 border-r ${pal.divider}`}>
        {bodyColors.map(c => {
          const active = bodyColor?.toLowerCase() === c.hex.toLowerCase()
          const isVeryLight = c.hex.toLowerCase() === '#fafafa' || c.hex.toLowerCase() === '#f5c400'
          return (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => onBodyColorChange?.(c)}
              className={`w-9 h-9 rounded-full shrink-0 transition-all cursor-pointer flex items-center justify-center ${
                active ? `ring-2 ${pal.activeRingColor} ring-offset-2 ${pal.swatchRingOffset} scale-110` : `${pal.swatchIdleBorder} hover:scale-105`
              }`}
              style={{ backgroundColor: c.hex }}
            >
              {active && <span className={`material-symbols-outlined text-sm ${isVeryLight ? 'text-slate-900' : 'text-white drop-shadow'}`}>check</span>}
            </button>
          )
        })}

        <label
          title="Custom Color Picker"
          className={`w-9 h-9 rounded-full shrink-0 border-2 border-dashed hover:border-current cursor-pointer flex items-center justify-center relative overflow-hidden ${pal.divider}`}
          style={{ backgroundColor: bodyColor }}
        >
          <span className="material-symbols-outlined text-white text-sm drop-shadow pointer-events-none">colorize</span>
          <input
            type="color"
            value={bodyColor || '#1B4D8E'}
            onChange={(e) => onCustomBodyColorChange?.(e.target.value.toUpperCase())}
            className="opacity-0 absolute inset-0 cursor-pointer"
          />
        </label>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {PAINT_FINISHES.map(fin => {
          const active = (bodyFinish || 'Metallic').toLowerCase() === fin.toLowerCase()
          return (
            <button
              key={fin}
              type="button"
              onClick={() => onBodyFinishChange?.(fin)}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer shrink-0 ${
                active ? pal.pillActive : pal.cardIdle
              }`}
            >
              {fin}
            </button>
          )
        })}
      </div>
    </>
  )
}

function PaintShelfStrip(props) {
  const { paintZone, rimColors, interiorColors, glassColors, rimColor, interiorColor, glassColor, selectedRim, selectedInterior, selectedGlass, onRimColorChange, onInteriorColorChange, onGlassColorChange, pal } = props
  if (paintZone === 'body') return <PaintBodyStrip {...props} />

  if (paintZone === 'rim') {
    return (
      <>
        <div className={`px-3 py-2 rounded-xl border shrink-0 min-w-[140px] ${pal.infoBox}`}>
          <span className={`text-[9px] font-mono uppercase block ${pal.labelText}`}>Wheel Rim Finish</span>
          <span className={`text-xs font-bold block truncate ${pal.bodyText}`}>{selectedRim?.name || 'Custom'}</span>
        </div>
        {rimColors.map(c => {
          const active = rimColor?.toLowerCase() === c.hex.toLowerCase()
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onRimColorChange?.(c)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                active ? pal.cardActive : pal.cardIdle
              }`}
            >
              <span className={`w-5 h-5 rounded-full border ${pal.swatchIdleBorder}`} style={{ backgroundColor: c.hex }} />
              <span className="text-[11px] font-bold whitespace-nowrap">{c.name.split(' (')[0]}</span>
            </button>
          )
        })}
      </>
    )
  }

  if (paintZone === 'interior') {
    return (
      <>
        <div className={`px-3 py-2 rounded-xl border shrink-0 min-w-[140px] ${pal.infoBox}`}>
          <span className={`text-[9px] font-mono uppercase block ${pal.labelText}`}>Cockpit Leather</span>
          <span className={`text-xs font-bold block ${pal.bodyText}`}>{selectedInterior?.name}</span>
        </div>
        {interiorColors.map(c => {
          const active = interiorColor?.toLowerCase() === c.hex.toLowerCase()
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onInteriorColorChange?.(c)}
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 shrink-0 cursor-pointer transition-all ${
                active ? pal.cardActive : pal.cardIdle
              }`}
            >
              <span className={`w-6 h-6 rounded-full border ${pal.swatchIdleBorder}`} style={{ backgroundColor: c.hex }} />
              <div className="text-left">
                <span className="text-[11px] font-bold block leading-tight">{c.name}</span>
                <span className={`text-[9px] font-mono ${pal.labelText}`}>{c.finish}</span>
              </div>
            </button>
          )
        })}
      </>
    )
  }

  return (
    <>
      <div className={`px-3 py-2 rounded-xl border shrink-0 min-w-[140px] ${pal.infoBox}`}>
        <span className={`text-[9px] font-mono uppercase block ${pal.labelText}`}>Window Tint</span>
        <span className={`text-xs font-bold block ${pal.bodyText}`}>{selectedGlass?.name}</span>
      </div>
      {glassColors.map(c => {
        const active = glassColor?.toLowerCase() === c.hex.toLowerCase()
        return (
          <button
            key={c.hex}
            type="button"
            onClick={() => onGlassColorChange?.(c)}
            className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 shrink-0 cursor-pointer transition-all ${
              active ? pal.cardActive : pal.cardIdle
            }`}
          >
            <span className={`w-6 h-6 rounded-full border ${pal.swatchIdleBorder}`} style={{ backgroundColor: c.hex }} />
            <span className="text-[11px] font-bold whitespace-nowrap">{c.name}</span>
          </button>
        )
      })}
    </>
  )
}

function PartsCategoryStrip({ categories, onSelectPartCategory, pal }) {
  return categories.map(cat => (
    <button
      key={cat.id}
      type="button"
      onClick={() => (cat.onClick ? cat.onClick() : onSelectPartCategory(cat.id))}
      className={`group shrink-0 w-44 p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
        cat.active ? pal.cardActive : pal.cardIdle
      }`}
    >
      <div className={`w-14 h-14 rounded-lg border overflow-hidden p-1 flex items-center justify-center shrink-0 ${pal.thumbBox}`} data-preserve-white="true">
        <img src={cat.img} alt={cat.label} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-black uppercase tracking-wide truncate ${pal.titleText}`}>{cat.label}</p>
        <p className={`text-[10px] font-mono truncate mt-0.5 ${cat.active ? pal.accentText : pal.labelText}`}>
          {cat.sub}
        </p>
      </div>
    </button>
  ))
}

function WheelsPartStrip({ isF30, activeCar, carPcd, selectedWheel, rimColor, wheelOptions, onSelectWheel, pal }) {
  const oemWheelLabel = isF30 ? 'BMW Style 397 18"' : `${activeCar?.brand || 'Factory'} OEM`
  return (
    <>
      <button
        type="button"
        onClick={() => onSelectWheel?.(null)}
        className={`shrink-0 w-52 p-2 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
          !selectedWheel ? pal.cardActive : pal.cardIdle
        }`}
      >
        <div className={`w-14 h-14 rounded-lg border p-1 shrink-0 flex items-center justify-center ${pal.thumbDarkBox}`}>
          <OemWheelThumb rimColor={rimColor} />
        </div>
        <div className="min-w-0">
          <span className={`text-[9px] font-mono font-bold uppercase ${pal.emeraldText}`}>Stock OEM</span>
          <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>{oemWheelLabel}</p>
          <p className={`text-[9.5px] font-mono ${pal.labelText}`}>PCD {carPcd} · $0</p>
        </div>
      </button>

      {wheelOptions.map(wheel => {
        const isWork = wheel.sku === 'WORK-VSXX-19-F458'
        const active = isWork
          ? Boolean(selectedWheel && (selectedWheel === wheel.sku || /work|vsxx/i.test(String(selectedWheel))))
          : selectedWheel === wheel.sku
        const wPcd = resolveWheelPcd(wheel, carPcd)
        const direct = wPcd.toLowerCase() === carPcd.toLowerCase()
        return (
          <button
            key={wheel.sku}
            type="button"
            onClick={() => onSelectWheel?.(active ? null : wheel)}
            className={`shrink-0 w-60 p-2 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
              active ? pal.cardActive : pal.cardIdle
            }`}
          >
            <div className={`w-14 h-14 rounded-lg border p-1 shrink-0 flex items-center justify-center ${pal.thumbBox}`} data-preserve-white="true">
              <img src={wheel.imageUrl || '/images/bbs-fi-r-wheel.jpg'} alt={wheel.name} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <span className={`text-[9px] font-mono font-bold uppercase ${direct ? pal.emeraldText : pal.amberText}`}>
                {direct ? `✓ Direct (${wPcd})` : `Adapter (${wPcd})`}
              </span>
              <p className={`text-[11px] font-bold truncate ${pal.bodyText}`} title={wheel.name || wheel.partName}>
                {wheel.name || wheel.partName}
              </p>
              <p className={`text-[10px] font-mono font-bold ${pal.accentText}`}>
                +${(wheel.priceUsd || 3800).toLocaleString()}
              </p>
            </div>
          </button>
        )
      })}
    </>
  )
}

function AeroPartStrip({ isF30, aeroPart, selectedBodykit, onToggleBodykit, pal }) {
  const aeroName = isF30 ? 'M-Performance Carbon Aero Kit' : (aeroPart.name || aeroPart.partName)
  return (
    <>
      <button
        type="button"
        onClick={() => { if (selectedBodykit) onToggleBodykit?.(aeroPart) }}
        className={`shrink-0 w-48 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          !selectedBodykit ? pal.cardActive : pal.cardIdle
        }`}
      >
        <div className={`w-14 h-14 rounded-lg border flex items-center justify-center shrink-0 ${pal.thumbDarkBox}`}>
          <span className="material-symbols-outlined text-2xl text-slate-300">directions_car</span>
        </div>
        <div className="min-w-0">
          <span className={`text-[9px] font-mono font-bold uppercase ${pal.emeraldText}`}>Factory Body</span>
          <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>OEM Bumpers &amp; Trim</p>
          <p className={`text-[10px] font-mono ${pal.labelText}`}>$0 USD</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleBodykit?.(aeroPart)}
        className={`shrink-0 w-72 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          selectedBodykit ? pal.cardActive : pal.cardIdle
        }`}
      >
        <div className={`w-14 h-14 rounded-lg border p-1 shrink-0 flex items-center justify-center ${pal.thumbBox}`} data-preserve-white="true">
          <img src={aeroPart.imageUrl || '/images/carbon-aero-package.jpg'} alt="Carbon Aero" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <span className={`text-[9px] font-mono font-bold uppercase ${pal.accentText}`}>
            {isF30 ? 'BMW M Performance' : aeroPart.brand}
          </span>
          <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>{aeroName}</p>
          <p className={`text-[9.5px] font-mono truncate ${pal.labelText}`}>
            Splitter · Skirts · Mirrors · Diffuser · +${(aeroPart.priceUsd || 3200).toLocaleString()}
          </p>
        </div>
      </button>
    </>
  )
}

function SpoilerPartStrip({ spoilerOptions, selectedSpoiler, onToggleSpoiler, pal }) {
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!selectedSpoiler) return
          const activeObj = spoilerOptions.find(s => isSpoilerMatch(s.sku, selectedSpoiler)) || spoilerOptions[0]
          onToggleSpoiler?.(activeObj)
        }}
        className={`shrink-0 w-44 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          !selectedSpoiler ? pal.cardActive : pal.cardIdle
        }`}
      >
        <div className={`w-14 h-14 rounded-lg border flex items-center justify-center shrink-0 ${pal.thumbDarkBox}`}>
          <span className="material-symbols-outlined text-2xl text-slate-300">horizontal_rule</span>
        </div>
        <div className="min-w-0">
          <span className={`text-[9px] font-mono font-bold uppercase ${pal.emeraldText}`}>Stock Trunk</span>
          <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>Clean Decklid</p>
          <p className={`text-[10px] font-mono ${pal.labelText}`}>$0 USD</p>
        </div>
      </button>

      {spoilerOptions.map(wing => {
        const active = isSpoilerMatch(wing.sku, selectedSpoiler)
        return (
          <button
            key={wing.sku}
            type="button"
            onClick={() => onToggleSpoiler?.(wing)}
            className={`shrink-0 w-64 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
              active ? pal.cardActive : pal.cardIdle
            }`}
          >
            <div className={`w-14 h-14 rounded-lg border p-1 shrink-0 flex items-center justify-center ${pal.thumbBox}`} data-preserve-white="true">
              <img src={wing.imageUrl || '/images/carbon-gt-wing.jpg'} alt={wing.name} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <span className={`text-[9px] font-mono font-bold uppercase ${pal.emeraldText}`}>
                {wing.sku === 'MP-DUCKTAIL-F30' ? 'OEM+ Carbon Lip' : 'Track Wing'}
              </span>
              <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>{wing.name || wing.partName}</p>
              <p className={`text-[10px] font-mono font-bold ${pal.accentText}`}>
                +${(wing.priceUsd || 2450).toLocaleString()}
              </p>
            </div>
          </button>
        )
      })}
    </>
  )
}

function BrakesPartStrip({ brakeDiscStyle, caliperColor, bremboPart, selectedParts, onBrakeDiscStyleChange, onCaliperColorChange, onToggleHardware, pal }) {
  const bremboActive = bremboPart ? selectedParts.some(p => (p.partId || p.id) === (bremboPart.partId || bremboPart.id)) : false
  return (
    <>
      <div className={`flex items-center gap-2 shrink-0 pr-3 border-r ${pal.divider}`}>
        {Object.values(BRAKE_DISC_PRESETS).map(disc => {
          const active = brakeDiscStyle === disc.id
          const sizeLabel = disc.id === 'OEM' ? 'Standard' : `+${Math.round((disc.scaleBoost - 1) * 100)}% Size`
          return (
            <button
              key={disc.id}
              type="button"
              onClick={() => onBrakeDiscStyleChange?.(disc.id)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                active ? pal.cardActive : pal.cardIdle
              }`}
            >
              <span className={`w-6 h-6 rounded-full border-2 border-dashed shrink-0 ${pal.discBorder}`} style={{ backgroundColor: disc.color }} />
              <div className="text-left">
                <span className={`text-[11px] font-bold block leading-tight ${pal.bodyText}`}>{DISC_LABELS[disc.id] || disc.name}</span>
                <span className={`text-[9px] font-mono ${pal.labelText}`}>{sizeLabel}</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className={`flex items-center gap-1.5 shrink-0 pr-3 border-r ${pal.divider}`}>
        <span className={`text-[9.5px] font-mono uppercase mr-1 ${pal.labelText}`}>Caliper:</span>
        {CALIPER_SWATCHES.map(sw => {
          const active = caliperColor?.toLowerCase() === sw.hex.toLowerCase()
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.name}
              onClick={() => onCaliperColorChange?.(sw.hex)}
              className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                active ? `ring-2 ${pal.activeRingColor} ring-offset-2 ${pal.swatchRingOffset} scale-110` : `${pal.swatchIdleBorder} hover:scale-105`
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          )
        })}
      </div>

      {bremboPart && (
        <button
          type="button"
          onClick={() => onToggleHardware?.(bremboPart)}
          className={`shrink-0 w-60 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
            bremboActive ? pal.cardActive : pal.cardIdle
          }`}
        >
          <div className={`w-12 h-12 rounded-lg p-1 shrink-0 border ${pal.thumbDarkBox}`}>
            <img src={bremboPart.imageUrl || '/images/brembo-gt-brake-kit.jpg'} alt="Brembo" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <span className={`text-[9px] font-mono font-bold uppercase ${pal.accentText}`}>Brembo BBK</span>
            <p className={`text-[11px] font-bold truncate ${pal.bodyText}`}>6-Piston Big Brake Kit</p>
            <p className={`text-[10px] font-mono font-bold ${pal.accentText}`}>+${(bremboPart.priceUsd || 3850).toLocaleString()}</p>
          </div>
        </button>
      )}
    </>
  )
}

function StanceShelfStrip({ rideHeightMm, wheelOffsetMm, caliperColor, onRideHeightChange, onWheelOffsetChange, onCaliperColorChange, pal }) {
  return (
    <>
      <div className={`flex items-center gap-1.5 shrink-0 pr-3 border-r ${pal.divider}`}>
        {STANCE_PRESETS.map(p => {
          const active = rideHeightMm === p.drop && wheelOffsetMm === p.offset
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onRideHeightChange?.(p.drop)
                onWheelOffsetChange?.(p.offset)
              }}
              className={`px-3 py-2 rounded-xl border text-left cursor-pointer transition-all shrink-0 ${
                active ? pal.cardActive : pal.cardIdle
              }`}
            >
              <span className={`text-[11px] font-bold block ${pal.bodyText}`}>{p.label}</span>
              <span className={`text-[9.5px] font-mono ${pal.labelText}`}>{p.drop}mm · +{p.offset}mm</span>
            </button>
          )
        })}
      </div>

      <div className="w-44 shrink-0 px-2">
        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
          <span className={`uppercase ${pal.labelText}`}>Ride Drop</span>
          <span className={`font-bold ${pal.bodyText}`}>{rideHeightMm} mm</span>
        </div>
        <input
          type="range"
          min={-40}
          max={0}
          step={5}
          value={rideHeightMm}
          onChange={e => onRideHeightChange?.(Number(e.target.value))}
          className={`w-full accent-[#0213B2] cursor-pointer h-1.5 rounded-lg ${pal.trackBg}`}
        />
      </div>

      <div className={`w-44 shrink-0 px-2 border-r pr-3 ${pal.divider}`}>
        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
          <span className={`uppercase ${pal.labelText}`}>Wheel Spacer</span>
          <span className={`font-bold ${pal.bodyText}`}>+{wheelOffsetMm} mm</span>
        </div>
        <input
          type="range"
          min={0}
          max={20}
          step={2}
          value={wheelOffsetMm}
          onChange={e => onWheelOffsetChange?.(Number(e.target.value))}
          className={`w-full accent-[#0213B2] cursor-pointer h-1.5 rounded-lg ${pal.trackBg}`}
        />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`text-[9.5px] font-mono uppercase mr-1 ${pal.labelText}`}>Calipers:</span>
        {CALIPER_SWATCHES.slice(0, 5).map(sw => {
          const active = caliperColor?.toLowerCase() === sw.hex.toLowerCase()
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.name}
              onClick={() => onCaliperColorChange?.(sw.hex)}
              className={`w-7 h-7 rounded-full cursor-pointer ${
                active ? `ring-2 ${pal.activeRingColor} ring-offset-2 ${pal.swatchRingOffset} scale-110` : pal.swatchIdleBorder
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          )
        })}
      </div>
    </>
  )
}

function StudioSceneStrip({ studioTheme, lightsOn, autoRotate, autoCamEnabled, onStudioThemeChange, onToggleLights, onToggleAutoRotate, onToggleAutoCam, isLightTheme, pal }) {
  return (
    <>
      {Object.values(STUDIO_THEMES).map(th => {
        const active = studioTheme === th.id
        return (
          <button
            key={th.id}
            type="button"
            onClick={() => onStudioThemeChange?.(th.id)}
            className={`shrink-0 px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
              active ? pal.cardActive : pal.cardIdle
            }`}
          >
            <span className={`w-8 h-8 rounded-lg border shrink-0 ${pal.swatchIdleBorder}`} style={{ backgroundColor: th.swatch }} />
            <div className="text-left">
              <span className={`text-xs font-bold block ${pal.bodyText}`}>{th.name}</span>
              <span className={`text-[9.5px] font-mono ${pal.labelText}`}>{th.isLight ? 'Light Mode Synced' : 'Dark Mode · High Key'}</span>
            </div>
          </button>
        )
      })}

      <div className={`flex items-center gap-2 pl-3 border-l shrink-0 ${pal.divider}`}>
        <button
          type="button"
          onClick={onToggleLights}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            lightsOn
              ? isLightTheme ? 'bg-amber-100 border-amber-500 text-amber-900' : 'bg-amber-500/20 border-amber-400 text-amber-300'
              : pal.chipIdle
          }`}
        >
          <span className="material-symbols-outlined text-sm">light_mode</span>
          <span>Lights {lightsOn ? 'ON' : 'OFF'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            autoRotate
              ? isLightTheme ? 'bg-[#0213B2] border-[#0213B2] text-white' : 'bg-[#0213B2]/35 border-[#60A5FA] text-[#93C5FD]'
              : pal.chipIdle
          }`}
        >
          <span className="material-symbols-outlined text-sm">360</span>
          <span>360° Spin</span>
        </button>
        <button
          type="button"
          onClick={onToggleAutoCam}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            autoCamEnabled
              ? isLightTheme ? 'bg-emerald-100 border-emerald-500 text-emerald-900' : 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
              : pal.chipIdle
          }`}
        >
          <span className="material-symbols-outlined text-sm">videocam</span>
          <span>Auto-Focus Cam</span>
        </button>
      </div>
    </>
  )
}

function buildCatalogData(partsCatalog, activeCar) {
  const isF30 = activeCar?.slug === 'bmw-320i-f30'
  const isBmw = isF30 || activeCar?.slug?.includes('bmw')
  const carPcd = activeCar?.stockBoltPattern || '5x114.3'

  const workWheel = partsCatalog.find(p => p.sku === 'WORK-VSXX-19-F458') || {
    sku: 'WORK-VSXX-19-F458',
    name: 'WORK VS-XX 19" Modular',
    partName: 'WORK VS-XX 19" Modular',
    brand: 'WORK Wheels',
    priceUsd: 4200,
    imageUrl: '/images/work-vs-xx-wheel.jpg',
    specifications: 'PCD 5x114.3',
  }
  const extraWheels = partsCatalog.filter(
    p =>
      p.sku !== 'WORK-VSXX-19-F458' &&
      (isF30 ? p.sku !== 'BBS-FIR-992-TITAN' : p.sku !== 'BBS-CHR-F30-5X120') &&
      (p.category?.toLowerCase().includes('wheel') || /FIR|TE37|CHR/i.test(p.sku || ''))
  )
  const wheelOptions = isF30
    ? [...extraWheels.filter(w => w.sku === 'BBS-CHR-F30-5X120'), workWheel, ...extraWheels.filter(w => w.sku !== 'BBS-CHR-F30-5X120')]
    : [workWheel, ...extraWheels]

  const aeroPart = partsCatalog.find(
    p => p.sku === 'CARB-AERO-F458' || (p.category?.toLowerCase().includes('aero') && !/wing/i.test(p.name || p.partName || '') && p.sku !== 'VOR-CF-AERO-992')
  ) || {
    sku: 'CARB-AERO-F458',
    name: isF30 ? 'M-Performance Carbon Aero Kit' : 'Carbon Fiber Aerodynamics Package',
    brand: isF30 ? 'BMW M Performance' : 'Track Aerodynamics',
    priceUsd: 3200,
    imageUrl: '/images/carbon-aero-package.jpg',
  }

  const mpDucktail = partsCatalog.find(p => p.sku === 'MP-DUCKTAIL-F30') || {
    sku: 'MP-DUCKTAIL-F30',
    name: 'M-Performance Carbon Ducktail',
    brand: 'BMW M Performance',
    priceUsd: 1140,
    imageUrl: '/images/carbon-aero-package.jpg',
  }
  const gtWing = partsCatalog.find(p => p.sku === 'GEN-GTWING-F458') || {
    sku: 'GEN-GTWING-F458',
    name: 'Carbon Aero GT Wing',
    brand: 'Track Aerodynamics',
    priceUsd: 2450,
    imageUrl: '/images/carbon-gt-wing.jpg',
  }
  const vorsteinerWing = partsCatalog.find(p => p.sku === 'VOR-CF-AERO-992') || {
    sku: 'VOR-CF-AERO-992',
    name: 'Vorsteiner Carbon Wing Kit',
    brand: 'Vorsteiner USA',
    priceUsd: 5800,
    imageUrl: '/images/gt3-carbon-wing.jpg',
  }

  const spoilerOptions = isBmw ? [mpDucktail, gtWing] : [gtWing, vorsteinerWing]
  const bremboPart = partsCatalog.find(p => p.sku === 'BRM-1N1.9042A2')
  const exhaustPart = partsCatalog.find(
    p => p.sku === 'AKR-EVO-TITAN-992' || /akrapov|exhaust/i.test(`${p.sku || ''} ${p.category || ''} ${p.name || p.partName || ''}`)
  ) || {
    sku: 'AKR-EVO-TITAN-992',
    name: 'Akrapovič Evolution Line Titanium Exhaust System',
    partName: 'Akrapovič Evolution Line Titanium Exhaust System',
    brand: 'Akrapovič',
    category: 'Exhaust Systems',
    priceUsd: 7400,
    imageUrl: '/images/akrapovic-evolution-line.jpg',
  }

  return { isF30, carPcd, wheelOptions, aeroPart, spoilerOptions, bremboPart, exhaustPart }
}

export default function StudioBottomShelf(props) {
  const {
    isOpen,
    onClose,
    activeDock,
    activePartCategory,
    onSelectPartCategory,
    activeCar,
    paintZone,
    onPaintZoneChange,
    partsCatalog = [],
    selectedParts = [],
    selectedWheel,
    wheelFinish,
    rimColor,
    selectedBodykit,
    selectedSpoiler,
    onSelectWheel,
    onWheelFinishChange,
    onToggleBodykit,
    onToggleSpoiler,
    onToggleHardware,
    caliperColor,
    onCaliperColorChange,
    brakeDiscStyle,
    onBrakeDiscStyleChange,
    rideHeightMm,
    onRideHeightChange,
    wheelOffsetMm,
    onWheelOffsetChange,
    isLightTheme = false,
  } = props

  const scrollRef = useRef(null)
  if (!isOpen || !activeDock) return null

  const pal = getShelfPalette(isLightTheme)
  const { isF30, carPcd, wheelOptions, aeroPart, spoilerOptions, bremboPart, exhaustPart } = buildCatalogData(partsCatalog, activeCar)

  const isBremboActive = selectedParts.some(p => p.sku === 'BRM-1N1.9042A2' || /brembo|brake/i.test(`${p.sku || ''} ${p.category || ''}`))
  const isExhaustActive = selectedParts.some(p => p.sku === 'AKR-EVO-TITAN-992' || /akrapov|exhaust/i.test(`${p.sku || ''} ${p.category || ''}`))

  const categories = [
    { id: 'wheels', label: 'Wheels', sub: resolveWheelSubLabel(selectedWheel), img: '/images/work-vs-xx-wheel.jpg', active: Boolean(selectedWheel) },
    { id: 'aero', label: 'Body & Aero', sub: selectedBodykit ? 'Carbon Aero ON' : 'OEM Body', img: '/images/carbon-aero-package.jpg', active: Boolean(selectedBodykit) },
    { id: 'spoilers', label: 'Spoilers', sub: resolveSpoilerSubLabel(selectedSpoiler), img: '/images/carbon-gt-wing.jpg', active: Boolean(selectedSpoiler) },
    { id: 'brakes', label: 'Brakes & Calipers', sub: BRAKE_SUB_LABELS[brakeDiscStyle] || 'OEM Rotor', img: '/images/brembo-gt-brake-kit.jpg', active: brakeDiscStyle !== 'OEM' || isBremboActive },
    {
      id: 'exhaust',
      label: 'Exhaust',
      sub: isExhaustActive ? 'Akrapovič Ti · ON' : `Akrapovič · +$${(exhaustPart.priceUsd || 7400).toLocaleString()}`,
      img: exhaustPart.imageUrl || '/images/akrapovic-evolution-line.jpg',
      active: isExhaustActive,
      onClick: () => onToggleHardware?.(exhaustPart),
    },
  ]

  const headerTitle = resolveShelfTitle(activeDock, activePartCategory, categories)
  const scrollByAmount = (delta) => scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })

  return (
    <div
      data-preserve-white={isLightTheme ? 'true' : undefined}
      style={{ backgroundColor: pal.panelBg }}
      className={`absolute bottom-0 inset-x-0 z-30 backdrop-blur-xl border-t transition-all ${pal.shellClass}`}
    >
      <div className={`px-4 h-9 border-b flex items-center justify-between gap-3 ${pal.headerClass}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`text-[11px] font-black uppercase tracking-wider truncate ${pal.titleText}`}>{headerTitle}</span>

          {activeDock === 'paint' && (
            <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${pal.zoneWrap}`}>
              {PAINT_ZONES.map(z => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onPaintZoneChange(z.id)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                    paintZone === z.id ? 'bg-[#0213B2] text-white' : pal.zoneIdle
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          )}

          {activeDock === 'parts' && activePartCategory === 'wheels' && (
            <WheelMicroControls
              wheelFinish={wheelFinish}
              rimColor={rimColor}
              onWheelFinishChange={onWheelFinishChange}
              wheelOffsetMm={wheelOffsetMm}
              onWheelOffsetChange={onWheelOffsetChange}
              pal={pal}
            />
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount(-260)}
            className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer ${pal.iconBtn}`}
            title="Scroll left"
          >
            <span className="material-symbols-outlined text-sm">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(260)}
            className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer ${pal.iconBtn}`}
            title="Scroll right"
          >
            <span className="material-symbols-outlined text-sm">chevron_right</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`ml-1 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-0.5 cursor-pointer ${pal.iconBtn}`}
          >
            <span className="material-symbols-outlined text-sm">keyboard_arrow_down</span>
            <span className="hidden sm:inline">Hide</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        style={{ scrollbarWidth: 'none' }}
        className="px-4 py-2.5 flex items-center gap-2.5 overflow-x-auto min-h-[100px]"
      >
        {activeDock === 'paint' && <PaintShelfStrip {...props} pal={pal} />}

        {activeDock === 'parts' && !activePartCategory && (
          <PartsCategoryStrip categories={categories} onSelectPartCategory={onSelectPartCategory} pal={pal} />
        )}

        {activeDock === 'parts' && activePartCategory && (
          <>
            <button
              type="button"
              onClick={() => onSelectPartCategory(null)}
              className={`shrink-0 w-24 h-[74px] rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${pal.backBtn}`}
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span className="text-[9.5px] font-black uppercase tracking-wider text-center leading-tight">
                Back to<br />Parts
              </span>
            </button>

            {activePartCategory === 'wheels' && (
              <WheelsPartStrip
                isF30={isF30}
                activeCar={activeCar}
                carPcd={carPcd}
                selectedWheel={selectedWheel}
                rimColor={rimColor}
                wheelOptions={wheelOptions}
                onSelectWheel={onSelectWheel}
                pal={pal}
              />
            )}
            {activePartCategory === 'aero' && (
              <AeroPartStrip isF30={isF30} aeroPart={aeroPart} selectedBodykit={selectedBodykit} onToggleBodykit={onToggleBodykit} pal={pal} />
            )}
            {activePartCategory === 'spoilers' && (
              <SpoilerPartStrip spoilerOptions={spoilerOptions} selectedSpoiler={selectedSpoiler} onToggleSpoiler={onToggleSpoiler} pal={pal} />
            )}
            {activePartCategory === 'brakes' && (
              <BrakesPartStrip
                brakeDiscStyle={brakeDiscStyle}
                caliperColor={caliperColor}
                bremboPart={bremboPart}
                selectedParts={selectedParts}
                onBrakeDiscStyleChange={onBrakeDiscStyleChange}
                onCaliperColorChange={onCaliperColorChange}
                onToggleHardware={onToggleHardware}
                pal={pal}
              />
            )}
          </>
        )}

        {activeDock === 'stance' && (
          <StanceShelfStrip
            rideHeightMm={rideHeightMm}
            wheelOffsetMm={wheelOffsetMm}
            caliperColor={caliperColor}
            onRideHeightChange={onRideHeightChange}
            onWheelOffsetChange={onWheelOffsetChange}
            onCaliperColorChange={onCaliperColorChange}
            pal={pal}
          />
        )}

        {activeDock === 'scene' && <StudioSceneStrip {...props} pal={pal} />}
      </div>
    </div>
  )
}
