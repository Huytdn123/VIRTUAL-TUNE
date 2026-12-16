import React from 'react'
import { WHEEL_FINISH_PRESETS } from '../CarScene3D'

const WHEEL_MATERIAL_DESC_MAP = {
  'WORK-VSXX-19-F458': '3-Piece Modular · Deep Lip Mesh',
  'BBS-CHR-F30-5X120': 'Motorsport Flow-Formed · CB 72.6mm',
}

function resolveWheelPcd(wheel, fallbackPcd) {
  const text = `${wheel.sku || ''} ${wheel.specifications || ''}`.toLowerCase()
  if (text.includes('5x120')) return '5x120'
  if (text.includes('5x112')) return '5x112'
  if (text.includes('5x114.3')) return '5x114.3'
  if (text.includes('5x130')) return '5x130'
  return fallbackPcd
}

function resolveOemWheelTitle(isF30, activeCar) {
  if (isF30) return 'BMW Style 397 18" Double-Spoke Alloy'
  if (activeCar) return `${activeCar.brand} ${activeCar.model} Stock Forged`
  return 'OEM Stock Forged Wheel'
}

function resolveWheelThumbnail(wheel) {
  if (wheel.imageUrl) return wheel.imageUrl
  if (wheel.sku?.includes('TE37')) return '/images/rays-te37-ultra.jpg'
  if (wheel.sku?.includes('WORK')) return '/images/work-vs-xx-wheel.jpg'
  return '/images/bbs-fi-r-wheel.jpg'
}

function resolveWheelPriceUsd(wheel) {
  if (wheel.priceUsd) return wheel.priceUsd
  if (wheel.priceVnd) return Math.round(wheel.priceVnd / 25000)
  return 3800
}

function isAftermarketWheelSelected(wheel, selectedWheel) {
  if (!selectedWheel) return false
  if (wheel.sku !== 'WORK-VSXX-19-F458') return selectedWheel === wheel.sku
  if (selectedWheel === wheel.sku) return true
  if (typeof selectedWheel !== 'string') return false
  const lower = selectedWheel.toLowerCase()
  return lower.includes('work') || lower.includes('vsxx')
}

/**
 * WheelSelector - Image-First 2D Visual Product Cards for Wheels & Rims Selection (Group 1)
 * Displays OEM Wheel, Finish Swatches, and Aftermarket Wheel Options with fitment badges
 */
export default function WheelSelector({
  partsCatalog = [],
  activeCar = null,
  selectedWheel,
  wheelFinish = 'GLOSS_BLACK',
  onSelectWheel,
  onWheelFinishChange,
  isDark = true,
}) {
  const isF30 = activeCar?.slug === 'bmw-320i-f30'
  const carPcd = activeCar?.stockBoltPattern || '5x114.3'

  const workWheel = partsCatalog.find(p => p.sku === 'WORK-VSXX-19-F458') || {
    sku: 'WORK-VSXX-19-F458',
    name: 'WORK VS-XX 19" Aftermarket Wheel',
    partName: 'WORK VS-XX 19" Aftermarket Wheel',
    brand: 'WORK Wheels',
    priceUsd: 4200,
    imageUrl: '/images/work-vs-xx-wheel.jpg',
    material: '3-Piece Modular Forged',
    specifications: '19-inch 3-piece modular forged construction • Classic mesh design • PCD 5x114.3'
  }

  const extraWheels = partsCatalog.filter(
    p =>
      p.sku !== 'WORK-VSXX-19-F458' &&
      (isF30 ? p.sku !== 'BBS-FIR-992-TITAN' : p.sku !== 'BBS-CHR-F30-5X120') &&
      (p.category?.toLowerCase().includes('wheel') || p.sku?.includes('FIR') || p.sku?.includes('TE37') || p.sku?.includes('CHR'))
  )

  // Prioritize F30 5x120 direct-fit wheels at the top when configuring BMW 320i F30
  const aftermarketWheels = isF30
    ? [
        ...extraWheels.filter(w => w.sku === 'BBS-CHR-F30-5X120'),
        workWheel,
        ...extraWheels.filter(w => w.sku !== 'BBS-CHR-F30-5X120'),
      ]
    : [workWheel, ...extraWheels]

  const oemTitle = resolveOemWheelTitle(isF30, activeCar)

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-sm text-[#6091C3]">adjust</span>
          <h4 className={`text-xs font-['Montserrat'] font-bold uppercase tracking-wider ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            1. Wheels & Rims
          </h4>
        </div>
        <span className="text-[10px] font-mono text-white/50">PCD {carPcd}</span>
      </div>

      {/* Aftermarket Wheel Finish Picker (3DTuning style) */}
      {selectedWheel && onWheelFinishChange && (
        <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
          <span className="text-[9px] font-mono uppercase tracking-wider text-white/45 block mb-1.5">
            Aftermarket Wheel Finish
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {Object.values(WHEEL_FINISH_PRESETS).map(preset => {
              const isActive = wheelFinish === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onWheelFinishChange(preset.id)}
                  className={`px-1.5 py-1 rounded-md text-[9px] font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0213B2]/25 border-[#6091C3] text-white'
                      : 'bg-black/30 border-white/10 text-white/60 hover:text-white hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="truncate">{preset.name.replace(' Black', ' Blk')}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2">
        {/* OEM Stock Wheel Card */}
        <button
          type="button"
          onClick={() => onSelectWheel?.(null)}
          className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
            !selectedWheel
              ? isDark
                ? 'border-[#3B82F6] bg-[#0213B2]/25 ring-1 ring-[#3B82F6]/60 shadow-lg shadow-[#0213B2]/15'
                : 'border-2 border-[#0213B2] bg-blue-50/90 ring-1 ring-[#0213B2]/30 shadow-md'
              : isDark
                ? 'border-white/15 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                : 'border border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-white shadow-xs'
          }`}
        >
          <div className="w-[72px] h-[72px] rounded-lg bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <span className="material-symbols-outlined text-3xl text-white/55">motion_photos_on</span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
              <span className="text-[9px] font-mono text-white/50 uppercase font-bold tracking-wider">
                {activeCar ? `${activeCar.brand} OEM` : 'Factory OEM'}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-[#DCFCE7]/20 text-[#16A34A] border border-[#16A34A]/30">
                Stock Fitment
              </span>
            </div>
            <span className="block text-xs font-['Montserrat'] font-bold text-white leading-snug truncate" title={oemTitle}>
              {oemTitle}
            </span>
            <span className="block text-[9.5px] text-white/40 font-mono mt-0.5 truncate">
              PCD {carPcd} · {activeCar?.stockWheelSizeInch ? `${activeCar.stockWheelSizeInch}" Factory` : 'Monoblock'}
            </span>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-[#16A34A]">
                $0 USD (Stock OEM)
              </span>
            </div>
          </div>

          <div className="shrink-0 pl-0.5">
            <span className={`material-symbols-outlined text-lg ${
              !selectedWheel
                ? isDark ? 'text-[#6091C3]' : 'text-[#0213B2]'
                : isDark ? 'text-white/20' : 'text-slate-400'
            }`}>
              {!selectedWheel ? 'radio_button_checked' : 'radio_button_unchecked'}
            </span>
          </div>
        </button>

        {/* Aftermarket Wheels */}
        {aftermarketWheels.map(wheel => {
          const isThisSelected = isAftermarketWheelSelected(wheel, selectedWheel)
          const wheelPcd = resolveWheelPcd(wheel, carPcd)
          const isDirectFit = wheelPcd.toLowerCase() === carPcd.toLowerCase()
          const thumbSrc = resolveWheelThumbnail(wheel)
          const descText = WHEEL_MATERIAL_DESC_MAP[wheel.sku] || wheel.material || 'Forged Motorsport Alloy'
          const priceUsd = resolveWheelPriceUsd(wheel)

          return (
            <button
              type="button"
              key={wheel.sku}
              onClick={() => onSelectWheel?.(isThisSelected ? null : wheel)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                isThisSelected
                  ? isDark
                    ? 'border-[#3B82F6] bg-[#0213B2]/25 ring-1 ring-[#3B82F6]/60 shadow-lg shadow-[#0213B2]/15'
                    : 'border-2 border-[#0213B2] bg-blue-50/90 ring-1 ring-[#0213B2]/30 shadow-md'
                  : isDark
                    ? 'border-white/15 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08]'
                    : 'border border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-white shadow-xs'
              }`}
            >
              <div className={`w-[72px] h-[72px] rounded-lg border p-1 flex items-center justify-center shrink-0 overflow-hidden ${
                isDark ? 'bg-black/50 border-white/15' : 'bg-white border-slate-200'
              }`}>
                <img
                  src={thumbSrc}
                  alt={wheel.name || wheel.partName}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <span className="text-[9px] font-mono text-[#6091C3] uppercase font-bold tracking-wider">
                    {wheel.brand || 'AFTERMARKET'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold border ${
                    isDirectFit
                      ? 'bg-[#DCFCE7]/15 text-[#16A34A] border-[#16A34A]/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                  }`}>
                    {isDirectFit ? `✓ Direct Fit (${wheelPcd})` : `Adapter (${wheelPcd})`}
                  </span>
                </div>
                <span className="block text-xs font-['Montserrat'] font-bold text-white leading-snug truncate" title={wheel.name || wheel.partName}>
                  {wheel.name || wheel.partName}
                </span>
                <span className="block text-[9.5px] text-white/40 font-mono mt-0.5 truncate">
                  {descText}
                </span>
                <div className="mt-1 flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${isThisSelected ? 'text-[#6091C3]' : 'text-white/80'}`}>
                    +${priceUsd.toLocaleString()} USD
                  </span>
                </div>
              </div>
              <div className="shrink-0 pl-0.5">
                <span className={`material-symbols-outlined text-lg ${
                  isThisSelected
                    ? isDark ? 'text-[#6091C3]' : 'text-[#0213B2]'
                    : isDark ? 'text-white/20' : 'text-slate-400'
                }`}>
                  {isThisSelected ? 'radio_button_checked' : 'radio_button_unchecked'}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
