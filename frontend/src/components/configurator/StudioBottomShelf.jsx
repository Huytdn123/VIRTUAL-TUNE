import React, { useRef } from 'react'
import { WHEEL_FINISH_PRESETS, BRAKE_DISC_PRESETS, STUDIO_THEMES } from '../CarScene3D'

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
  { id: 'rim', label: 'OEM Rims' },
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

function WheelMicroControls({ wheelFinish, onWheelFinishChange, wheelOffsetMm, onWheelOffsetChange }) {
  return (
    <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/15">
      <span className="text-[9.5px] font-mono text-white/45 uppercase">Finish:</span>
      <div className="flex items-center gap-1">
        {Object.values(WHEEL_FINISH_PRESETS).map(preset => (
          <button
            key={preset.id}
            type="button"
            title={preset.name}
            onClick={() => onWheelFinishChange?.(preset.id)}
            className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
              wheelFinish === preset.id ? 'ring-2 ring-[#6091C3] scale-110 border-white' : 'border-white/30 hover:scale-105'
            }`}
            style={{ backgroundColor: preset.hex }}
          />
        ))}
      </div>
      <span className="text-[9.5px] font-mono text-white/45 uppercase ml-1">Offset:</span>
      <div className="flex items-center gap-1 bg-white/[0.06] rounded-md px-1 py-0.5 border border-white/10 text-[10px] font-mono">
        <button
          type="button"
          onClick={() => onWheelOffsetChange?.(Math.max(0, (wheelOffsetMm || 0) - 4))}
          className="px-1 text-white/70 hover:text-white cursor-pointer"
        >
          −
        </button>
        <span className="min-w-[36px] text-center font-bold text-[#93C5FD]">+{wheelOffsetMm || 0}mm</span>
        <button
          type="button"
          onClick={() => onWheelOffsetChange?.(Math.min(20, (wheelOffsetMm || 0) + 4))}
          className="px-1 text-white/70 hover:text-white cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  )
}

function PaintBodyStrip({ bodyColors, bodyColor, bodyFinish, selectedBody, onBodyColorChange, onBodyFinishChange, onCustomBodyColorChange }) {
  return (
    <>
      <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 min-w-[130px]">
        <span className="text-[9px] font-mono uppercase text-white/40 block">Selected Paint</span>
        <span className="text-xs font-bold text-white block truncate">{selectedBody?.name || 'Custom'}</span>
        <span className="text-[10px] font-mono text-[#93C5FD]">{bodyFinish} · {bodyColor}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0 pr-2 border-r border-white/10">
        {bodyColors.map(c => {
          const active = bodyColor?.toLowerCase() === c.hex.toLowerCase()
          return (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => onBodyColorChange?.(c)}
              className={`w-9 h-9 rounded-full shrink-0 transition-all cursor-pointer flex items-center justify-center ${
                active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0c0d14] scale-110' : 'ring-1 ring-white/20 hover:scale-105'
              }`}
              style={{ backgroundColor: c.hex }}
            >
              {active && <span className="material-symbols-outlined text-white text-sm drop-shadow">check</span>}
            </button>
          )
        })}

        <label
          title="Custom Color Picker"
          className="w-9 h-9 rounded-full shrink-0 border-2 border-dashed border-white/35 hover:border-white cursor-pointer flex items-center justify-center relative overflow-hidden"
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
                active
                  ? 'bg-[#0213B2] border-[#6091C3] text-white shadow-md'
                  : 'bg-white/[0.04] border-white/10 text-white/60 hover:text-white hover:border-white/25'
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
  const { paintZone, rimColors, interiorColors, glassColors, rimColor, interiorColor, glassColor, selectedRim, selectedInterior, selectedGlass, onRimColorChange, onInteriorColorChange, onGlassColorChange } = props
  if (paintZone === 'body') return <PaintBodyStrip {...props} />

  if (paintZone === 'rim') {
    return (
      <>
        <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 min-w-[140px]">
          <span className="text-[9px] font-mono uppercase text-white/40 block">OEM Rim Color</span>
          <span className="text-xs font-bold text-white block truncate">{selectedRim?.name || 'Custom'}</span>
        </div>
        {rimColors.map(c => {
          const active = rimColor?.toLowerCase() === c.hex.toLowerCase()
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onRimColorChange?.(c)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                active ? 'bg-[#0213B2]/25 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white'
              }`}
            >
              <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: c.hex }} />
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
        <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 min-w-[140px]">
          <span className="text-[9px] font-mono uppercase text-white/40 block">Cockpit Leather</span>
          <span className="text-xs font-bold text-white block">{selectedInterior?.name}</span>
        </div>
        {interiorColors.map(c => {
          const active = interiorColor?.toLowerCase() === c.hex.toLowerCase()
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onInteriorColorChange?.(c)}
              className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 shrink-0 cursor-pointer transition-all ${
                active ? 'bg-[#0213B2]/25 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white'
              }`}
            >
              <span className="w-6 h-6 rounded-full border border-white/30" style={{ backgroundColor: c.hex }} />
              <div className="text-left">
                <span className="text-[11px] font-bold block leading-tight">{c.name}</span>
                <span className="text-[9px] text-white/45 font-mono">{c.finish}</span>
              </div>
            </button>
          )
        })}
      </>
    )
  }

  return (
    <>
      <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 shrink-0 min-w-[140px]">
        <span className="text-[9px] font-mono uppercase text-white/40 block">Window Tint</span>
        <span className="text-xs font-bold text-white block">{selectedGlass?.name}</span>
      </div>
      {glassColors.map(c => {
        const active = glassColor?.toLowerCase() === c.hex.toLowerCase()
        return (
          <button
            key={c.hex}
            type="button"
            onClick={() => onGlassColorChange?.(c)}
            className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 shrink-0 cursor-pointer transition-all ${
              active ? 'bg-[#0213B2]/25 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white'
            }`}
          >
            <span className="w-6 h-6 rounded-full border border-white/30" style={{ backgroundColor: c.hex }} />
            <span className="text-[11px] font-bold whitespace-nowrap">{c.name}</span>
          </button>
        )
      })}
    </>
  )
}

function PartsCategoryStrip({ categories, onSelectPartCategory }) {
  return categories.map(cat => (
    <button
      key={cat.id}
      type="button"
      onClick={() => onSelectPartCategory(cat.id)}
      className={`group shrink-0 w-44 p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
        cat.active
          ? 'bg-[#0213B2]/20 border-[#6091C3] ring-1 ring-[#6091C3]/40'
          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/25'
      }`}
    >
      <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 overflow-hidden p-1 flex items-center justify-center shrink-0">
        <img src={cat.img} alt={cat.label} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-black text-white uppercase tracking-wide truncate">{cat.label}</p>
        <p className={`text-[10px] font-mono truncate mt-0.5 ${cat.active ? 'text-[#93C5FD]' : 'text-white/45'}`}>
          {cat.sub}
        </p>
      </div>
    </button>
  ))
}

function WheelsPartStrip({ isF30, activeCar, carPcd, selectedWheel, wheelOptions, onSelectWheel }) {
  const oemWheelLabel = isF30 ? 'BMW Style 397 18"' : `${activeCar?.brand || 'Factory'} OEM`
  return (
    <>
      <button
        type="button"
        onClick={() => onSelectWheel?.(null)}
        className={`shrink-0 w-52 p-2 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
          !selectedWheel ? 'bg-[#0213B2]/25 border-[#6091C3]' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 p-1 shrink-0 flex items-center justify-center">
          <img src="/images/bbs-fi-r-wheel.jpg" alt="OEM" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0">
          <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase">Stock OEM</span>
          <p className="text-[11px] font-bold text-white truncate">{oemWheelLabel}</p>
          <p className="text-[9.5px] font-mono text-white/45">PCD {carPcd} · $0</p>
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
              active ? 'bg-[#0213B2]/25 border-[#6091C3] ring-1 ring-[#6091C3]/40' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
            }`}
          >
            <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 p-1 shrink-0 flex items-center justify-center">
              <img src={wheel.imageUrl || '/images/bbs-fi-r-wheel.jpg'} alt={wheel.name} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <span className={`text-[9px] font-mono font-bold uppercase ${direct ? 'text-emerald-400' : 'text-amber-300'}`}>
                {direct ? `✓ Direct (${wPcd})` : `Adapter (${wPcd})`}
              </span>
              <p className="text-[11px] font-bold text-white truncate" title={wheel.name || wheel.partName}>
                {wheel.name || wheel.partName}
              </p>
              <p className="text-[10px] font-mono font-bold text-[#93C5FD]">
                +${(wheel.priceUsd || 3800).toLocaleString()}
              </p>
            </div>
          </button>
        )
      })}
    </>
  )
}

function AeroPartStrip({ isF30, aeroPart, selectedBodykit, onToggleBodykit }) {
  const aeroName = isF30 ? 'M-Performance Carbon Aero Kit' : (aeroPart.name || aeroPart.partName)
  return (
    <>
      <button
        type="button"
        onClick={() => { if (selectedBodykit) onToggleBodykit?.(aeroPart) }}
        className={`shrink-0 w-48 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          !selectedBodykit ? 'bg-[#0213B2]/25 border-[#6091C3]' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-2xl text-white/40">directions_car</span>
        </div>
        <div className="min-w-0">
          <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase">Factory Body</span>
          <p className="text-[11px] font-bold text-white truncate">OEM Bumpers &amp; Trim</p>
          <p className="text-[10px] font-mono text-white/45">$0 USD</p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleBodykit?.(aeroPart)}
        className={`shrink-0 w-72 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          selectedBodykit ? 'bg-[#0213B2]/25 border-[#6091C3] ring-1 ring-[#6091C3]/40' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 p-1 shrink-0 flex items-center justify-center">
          <img src={aeroPart.imageUrl || '/images/carbon-aero-package.jpg'} alt="Carbon Aero" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[9px] font-mono text-[#6091C3] font-bold uppercase">
            {isF30 ? 'BMW M Performance' : aeroPart.brand}
          </span>
          <p className="text-[11px] font-bold text-white truncate">{aeroName}</p>
          <p className="text-[9.5px] font-mono text-white/45 truncate">
            Splitter · Skirts · Mirrors · Diffuser · +${(aeroPart.priceUsd || 3200).toLocaleString()}
          </p>
        </div>
      </button>
    </>
  )
}

function SpoilerPartStrip({ spoilerOptions, selectedSpoiler, onToggleSpoiler }) {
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
          !selectedSpoiler ? 'bg-[#0213B2]/25 border-[#6091C3]' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-2xl text-white/40">horizontal_rule</span>
        </div>
        <div className="min-w-0">
          <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase">Stock Trunk</span>
          <p className="text-[11px] font-bold text-white truncate">Clean Decklid</p>
          <p className="text-[10px] font-mono text-white/45">$0 USD</p>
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
              active ? 'bg-[#0213B2]/25 border-[#6091C3] ring-1 ring-[#6091C3]/40' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
            }`}
          >
            <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 p-1 shrink-0 flex items-center justify-center">
              <img src={wing.imageUrl || '/images/carbon-gt-wing.jpg'} alt={wing.name} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase">
                {wing.sku === 'MP-DUCKTAIL-F30' ? 'OEM+ Carbon Lip' : 'Track Wing'}
              </span>
              <p className="text-[11px] font-bold text-white truncate">{wing.name || wing.partName}</p>
              <p className="text-[10px] font-mono font-bold text-[#93C5FD]">
                +${(wing.priceUsd || 2450).toLocaleString()}
              </p>
            </div>
          </button>
        )
      })}
    </>
  )
}

function BrakesPartStrip({ brakeDiscStyle, caliperColor, bremboPart, selectedParts, onBrakeDiscStyleChange, onCaliperColorChange, onToggleHardware }) {
  const bremboActive = bremboPart ? selectedParts.some(p => (p.partId || p.id) === (bremboPart.partId || bremboPart.id)) : false
  return (
    <>
      <div className="flex items-center gap-2 shrink-0 pr-3 border-r border-white/10">
        {Object.values(BRAKE_DISC_PRESETS).map(disc => {
          const active = brakeDiscStyle === disc.id
          const sizeLabel = disc.id === 'OEM' ? 'Standard' : `+${Math.round((disc.scaleBoost - 1) * 100)}% Size`
          return (
            <button
              key={disc.id}
              type="button"
              onClick={() => onBrakeDiscStyleChange?.(disc.id)}
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                active ? 'bg-[#0213B2]/25 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white'
              }`}
            >
              <span className="w-6 h-6 rounded-full border-2 border-dashed border-white/40 shrink-0" style={{ backgroundColor: disc.color }} />
              <div className="text-left">
                <span className="text-[11px] font-bold block leading-tight">{DISC_LABELS[disc.id] || disc.name}</span>
                <span className="text-[9px] font-mono text-white/45">{sizeLabel}</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-1.5 shrink-0 pr-3 border-r border-white/10">
        <span className="text-[9.5px] font-mono uppercase text-white/45 mr-1">Caliper:</span>
        {CALIPER_SWATCHES.map(sw => {
          const active = caliperColor?.toLowerCase() === sw.hex.toLowerCase()
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.name}
              onClick={() => onCaliperColorChange?.(sw.hex)}
              className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0c0d14] scale-110' : 'ring-1 ring-white/20 hover:scale-105'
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
            bremboActive ? 'bg-[#0213B2]/25 border-[#6091C3]' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
          }`}
        >
          <div className="w-12 h-12 rounded-lg bg-black/50 p-1 shrink-0">
            <img src={bremboPart.imageUrl || '/images/brembo-gt-brake-kit.jpg'} alt="Brembo" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-mono text-[#6091C3] font-bold uppercase">Brembo BBK</span>
            <p className="text-[11px] font-bold text-white truncate">6-Piston Big Brake Kit</p>
            <p className="text-[10px] font-mono text-[#93C5FD]">+${(bremboPart.priceUsd || 3850).toLocaleString()}</p>
          </div>
        </button>
      )}
    </>
  )
}

function HardwarePartStrip({ hardwareItems, selectedParts, onToggleHardware }) {
  return hardwareItems.map(hw => {
    const active = selectedParts.some(p => (p.partId || p.id) === (hw.partId || hw.id))
    return (
      <button
        key={hw.sku || hw.id}
        type="button"
        onClick={() => onToggleHardware?.(hw)}
        className={`shrink-0 w-64 p-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
          active ? 'bg-[#0213B2]/25 border-[#6091C3] ring-1 ring-[#6091C3]/40' : 'bg-white/[0.04] border-white/10 hover:border-white/25'
        }`}
      >
        <div className="w-14 h-14 rounded-lg bg-black/50 border border-white/10 p-1 shrink-0 flex items-center justify-center">
          <img src={hw.imageUrl || '/images/akrapovic-evolution-line.jpg'} alt={hw.name} className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-[9px] font-mono text-[#6091C3] font-bold uppercase">{hw.brand || 'Performance'}</span>
          <p className="text-[11px] font-bold text-white truncate">{hw.name || hw.partName}</p>
          <p className="text-[10px] font-mono font-bold text-[#93C5FD]">+${(hw.priceUsd || 2500).toLocaleString()}</p>
        </div>
      </button>
    )
  })
}

function StanceShelfStrip({ rideHeightMm, wheelOffsetMm, caliperColor, onRideHeightChange, onWheelOffsetChange, onCaliperColorChange }) {
  return (
    <>
      <div className="flex items-center gap-1.5 shrink-0 pr-3 border-r border-white/10">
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
                active ? 'bg-[#0213B2]/30 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white'
              }`}
            >
              <span className="text-[11px] font-bold block">{p.label}</span>
              <span className="text-[9.5px] font-mono text-white/45">{p.drop}mm · +{p.offset}mm</span>
            </button>
          )
        })}
      </div>

      <div className="w-44 shrink-0 px-2">
        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
          <span className="text-white/55 uppercase">Ride Drop</span>
          <span className="text-white font-bold">{rideHeightMm} mm</span>
        </div>
        <input
          type="range"
          min={-40}
          max={0}
          step={5}
          value={rideHeightMm}
          onChange={e => onRideHeightChange?.(Number(e.target.value))}
          className="w-full accent-[#6091C3] cursor-pointer h-1.5 bg-white/15 rounded-lg"
        />
      </div>

      <div className="w-44 shrink-0 px-2 border-r border-white/10 pr-3">
        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
          <span className="text-white/55 uppercase">Wheel Spacer</span>
          <span className="text-white font-bold">+{wheelOffsetMm} mm</span>
        </div>
        <input
          type="range"
          min={0}
          max={20}
          step={2}
          value={wheelOffsetMm}
          onChange={e => onWheelOffsetChange?.(Number(e.target.value))}
          className="w-full accent-[#6091C3] cursor-pointer h-1.5 bg-white/15 rounded-lg"
        />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[9.5px] font-mono uppercase text-white/45 mr-1">Calipers:</span>
        {CALIPER_SWATCHES.slice(0, 5).map(sw => {
          const active = caliperColor?.toLowerCase() === sw.hex.toLowerCase()
          return (
            <button
              key={sw.hex}
              type="button"
              title={sw.name}
              onClick={() => onCaliperColorChange?.(sw.hex)}
              className={`w-7 h-7 rounded-full cursor-pointer ${
                active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0c0d14] scale-110' : 'ring-1 ring-white/20'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          )
        })}
      </div>
    </>
  )
}

function StudioSceneStrip({ studioTheme, lightsOn, autoRotate, autoCamEnabled, onStudioThemeChange, onToggleLights, onToggleAutoRotate, onToggleAutoCam }) {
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
              active ? 'bg-[#0213B2]/25 border-[#6091C3] text-white' : 'bg-white/[0.04] border-white/10 text-white/70 hover:text-white'
            }`}
          >
            <span className="w-8 h-8 rounded-lg border border-white/25 shrink-0" style={{ backgroundColor: th.swatch }} />
            <div className="text-left">
              <span className="text-xs font-bold block">{th.name}</span>
              <span className="text-[9.5px] font-mono text-white/45">{th.isLight ? 'Bright Studio' : 'Mood Studio'}</span>
            </div>
          </button>
        )
      })}

      <div className="flex items-center gap-2 pl-3 border-l border-white/10 shrink-0">
        <button
          type="button"
          onClick={onToggleLights}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            lightsOn ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-white/[0.04] border-white/10 text-white/65'
          }`}
        >
          <span className="material-symbols-outlined text-sm">light_mode</span>
          <span>Lights {lightsOn ? 'ON' : 'OFF'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleAutoRotate}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            autoRotate ? 'bg-[#0213B2]/30 border-[#6091C3] text-[#93C5FD]' : 'bg-white/[0.04] border-white/10 text-white/65'
          }`}
        >
          <span className="material-symbols-outlined text-sm">360</span>
          <span>360° Spin</span>
        </button>
        <button
          type="button"
          onClick={onToggleAutoCam}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            autoCamEnabled ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-white/[0.04] border-white/10 text-white/65'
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
    p => p.sku !== 'WORK-VSXX-19-F458' && (p.category?.toLowerCase().includes('wheel') || /FIR|TE37|CHR/i.test(p.sku || ''))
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
    imageUrl: '/images/vorsteiner-carbon-aero.jpg',
  }

  const spoilerOptions = isBmw ? [mpDucktail, gtWing] : [gtWing, vorsteinerWing]
  const bremboPart = partsCatalog.find(p => p.sku === 'BRM-1N1.9042A2')
  const hardwareItems = partsCatalog.filter(
    p =>
      !p.category?.toLowerCase().includes('wheel') &&
      !p.category?.toLowerCase().includes('aero') &&
      !p.category?.toLowerCase().includes('spoiler') &&
      p.sku !== 'VOR-CF-AERO-992' &&
      p.sku !== 'CARB-AERO-F458'
  )

  return { isF30, carPcd, wheelOptions, aeroPart, spoilerOptions, bremboPart, hardwareItems }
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
  } = props

  const scrollRef = useRef(null)
  if (!isOpen || !activeDock) return null

  const { isF30, carPcd, wheelOptions, aeroPart, spoilerOptions, bremboPart, hardwareItems } = buildCatalogData(partsCatalog, activeCar)

  const installedHardwareCount = selectedParts.filter(
    p => !/wheel|aero|spoiler|wing|ducktail/i.test(`${p.category || ''} ${p.sku || ''}`)
  ).length

  const categories = [
    { id: 'wheels', label: 'Wheels', sub: resolveWheelSubLabel(selectedWheel), img: '/images/work-vs-xx-wheel.jpg', active: Boolean(selectedWheel) },
    { id: 'aero', label: 'Body & Aero', sub: selectedBodykit ? 'Carbon Aero ON' : 'OEM Body', img: '/images/carbon-aero-package.jpg', active: Boolean(selectedBodykit) },
    { id: 'spoilers', label: 'Spoilers', sub: resolveSpoilerSubLabel(selectedSpoiler), img: '/images/carbon-gt-wing.jpg', active: Boolean(selectedSpoiler) },
    { id: 'brakes', label: 'Brakes & Calipers', sub: BRAKE_SUB_LABELS[brakeDiscStyle] || 'OEM Rotor', img: '/images/brembo-gt-brake-kit.jpg', active: brakeDiscStyle !== 'OEM' },
    { id: 'hardware', label: 'Exhaust & Coilovers', sub: `${installedHardwareCount} Installed`, img: '/images/akrapovic-evolution-line.jpg', active: selectedParts.some(p => /AKR|KW|BRM/i.test(p.sku || '')) },
  ]

  const headerTitle = resolveShelfTitle(activeDock, activePartCategory, categories)
  const scrollByAmount = (delta) => scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })

  return (
    <div
      style={{ backgroundColor: 'rgba(12, 13, 20, 0.94)' }}
      className="absolute bottom-0 inset-x-0 z-30 backdrop-blur-xl border-t border-white/15 shadow-[0_-12px_40px_rgba(0,0,0,0.65)] transition-all"
    >
      <div className="px-4 h-9 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-black uppercase tracking-wider text-white truncate">{headerTitle}</span>

          {activeDock === 'paint' && (
            <div className="flex items-center gap-1 bg-white/[0.05] p-0.5 rounded-lg border border-white/10">
              {PAINT_ZONES.map(z => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => onPaintZoneChange(z.id)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                    paintZone === z.id ? 'bg-[#0213B2] text-white' : 'text-white/55 hover:text-white'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          )}

          {activeDock === 'parts' && activePartCategory === 'wheels' && selectedWheel && (
            <WheelMicroControls
              wheelFinish={wheelFinish}
              onWheelFinishChange={onWheelFinishChange}
              wheelOffsetMm={wheelOffsetMm}
              onWheelOffsetChange={onWheelOffsetChange}
            />
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount(-260)}
            className="w-6 h-6 rounded-md bg-white/5 hover:bg-white/15 text-white/60 hover:text-white flex items-center justify-center cursor-pointer"
            title="Scroll left"
          >
            <span className="material-symbols-outlined text-sm">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(260)}
            className="w-6 h-6 rounded-md bg-white/5 hover:bg-white/15 text-white/60 hover:text-white flex items-center justify-center cursor-pointer"
            title="Scroll right"
          >
            <span className="material-symbols-outlined text-sm">chevron_right</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white/80 hover:text-white flex items-center gap-0.5 cursor-pointer"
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
        {activeDock === 'paint' && <PaintShelfStrip {...props} />}

        {activeDock === 'parts' && !activePartCategory && (
          <PartsCategoryStrip categories={categories} onSelectPartCategory={onSelectPartCategory} />
        )}

        {activeDock === 'parts' && activePartCategory && (
          <>
            <button
              type="button"
              onClick={() => onSelectPartCategory(null)}
              className="shrink-0 w-24 h-[74px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 flex flex-col items-center justify-center gap-1 text-white/80 hover:text-white cursor-pointer transition-all"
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
                wheelOptions={wheelOptions}
                onSelectWheel={onSelectWheel}
              />
            )}
            {activePartCategory === 'aero' && (
              <AeroPartStrip isF30={isF30} aeroPart={aeroPart} selectedBodykit={selectedBodykit} onToggleBodykit={onToggleBodykit} />
            )}
            {activePartCategory === 'spoilers' && (
              <SpoilerPartStrip spoilerOptions={spoilerOptions} selectedSpoiler={selectedSpoiler} onToggleSpoiler={onToggleSpoiler} />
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
              />
            )}
            {activePartCategory === 'hardware' && (
              <HardwarePartStrip hardwareItems={hardwareItems} selectedParts={selectedParts} onToggleHardware={onToggleHardware} />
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
          />
        )}

        {activeDock === 'scene' && <StudioSceneStrip {...props} />}
      </div>
    </div>
  )
}
