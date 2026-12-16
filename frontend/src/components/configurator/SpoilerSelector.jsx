import React from 'react'

const WING_SUBTITLE_MAP = {
  'VOR-CF-AERO-992': 'Carbon Wing Blade + Rear Diffuser',
  'MP-DUCKTAIL-F30': 'Pre-preg Dry Carbon · F30 Decklid Lip',
}

function getWingImageUrl(wing) {
  if (wing.imageUrl) return wing.imageUrl
  return wing.sku === 'GEN-GTWING-F458'
    ? '/images/carbon-gt-wing.jpg'
    : '/images/vorsteiner-carbon-aero.jpg'
}

function getWingPriceUsd(wing) {
  if (wing.priceUsd) return wing.priceUsd
  if (wing.priceVnd) return Math.round(wing.priceVnd / 25000)
  return 2450
}

/**
 * SpoilerSelector - Image-First 2D Visual Product Cards for Rear Spoiler & Wing (Group 3)
 * Strictly contains rear spoilers, GT wings, and aero wing packages.
 * Includes Vorsteiner Aero Carbon Wing Package and Big Country Labs Style GT Wing.
 */
export default function SpoilerSelector({
  partsCatalog = [],
  activeCar = null,
  selectedSpoiler,
  onToggleSpoiler,
}) {
  const isBmwF30 = activeCar?.slug === 'bmw-320i-f30' || activeCar?.slug?.includes('bmw')

  const mpDucktailPart = partsCatalog.find(p => p.sku === 'MP-DUCKTAIL-F30') || {
    sku: 'MP-DUCKTAIL-F30',
    name: 'BMW M-Performance Carbon Trunk Lip Spoiler (F30)',
    partName: 'BMW M-Performance Carbon Trunk Lip Spoiler (F30)',
    priceUsd: 1140,
    imageUrl: '/images/carbon-aero-package.jpg',
    brand: 'BMW M Performance'
  }

  const gtWingPart = partsCatalog.find(p => p.sku === 'GEN-GTWING-F458') || {
    sku: 'GEN-GTWING-F458',
    name: 'Carbon Aero GT Wing',
    partName: 'Carbon Aero GT Wing',
    priceUsd: 2450,
    imageUrl: '/images/carbon-gt-wing.jpg',
    brand: 'Track Aerodynamics'
  }

  // Vorsteiner Aero Carbon Wing & Diffuser package (classified under Rear Spoiler & Wing)
  const vorsteinerPart = partsCatalog.find(p => p.sku === 'VOR-CF-AERO-992') || {
    sku: 'VOR-CF-AERO-992',
    name: 'Vorsteiner Aero Carbon Wing & Rear Diffuser Package',
    partName: 'Vorsteiner Aero Carbon Wing & Rear Diffuser Package',
    priceUsd: 5800,
    imageUrl: '/images/vorsteiner-carbon-aero.jpg',
    brand: 'Vorsteiner USA'
  }

  const wingOptions = isBmwF30
    ? [mpDucktailPart, gtWingPart]
    : [gtWingPart, vorsteinerPart]

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-sm text-[#6091C3]">air</span>
          <h4 className="text-xs font-['Montserrat'] font-bold uppercase tracking-wider text-white">
            3. Rear Spoiler & Wing
          </h4>
        </div>
        <span className="text-[10px] font-mono text-white/50">Track Downforce Wing</span>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {wingOptions.map(wing => {
          const isThisChecked = Boolean(
            selectedSpoiler &&
            (selectedSpoiler === wing.sku ||
             (wing.sku === 'GEN-GTWING-F458' && selectedSpoiler === 'big-country-labs-style-wing'))
          )

          const wingImage = getWingImageUrl(wing)
          const wingSubtitle = WING_SUBTITLE_MAP[wing.sku] || 'Carbon Airfoil · Twin Uprights'
          const wingPriceUsd = getWingPriceUsd(wing)

          return (
            <button
              type="button"
              key={wing.sku}
              onClick={() => onToggleSpoiler?.(wing)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                isThisChecked
                  ? 'bg-[#0213B2]/15 border-[#0213B2] ring-1 ring-[#0213B2]/60 shadow-lg shadow-[#0213B2]/10'
                  : 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.06]'
              }`}
            >
              {/* 2D Product Thumbnail */}
              <div className="w-[72px] h-[72px] rounded-lg bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={wingImage}
                  alt={wing.name || wing.partName}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                  <span className="text-[9px] font-mono text-[#6091C3] uppercase font-bold tracking-wider">
                    {wing.brand || 'Track Spec'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-[#DCFCE7]/15 text-[#16A34A] border border-[#16A34A]/30">
                    {wing.sku === 'MP-DUCKTAIL-F30' ? 'OEM+ Ducktail' : 'Track Wing'}
                  </span>
                </div>
                <span className="block text-xs font-['Montserrat'] font-bold text-white leading-snug truncate" title={wing.name || wing.partName}>
                  {wing.name || wing.partName}
                </span>
                <span className="block text-[9.5px] text-white/40 font-mono mt-0.5 truncate">
                  {wingSubtitle}
                </span>
                <div className="mt-1 flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${isThisChecked ? 'text-[#6091C3]' : 'text-white/80'}`}>
                    +${wingPriceUsd.toLocaleString()} USD
                  </span>
                </div>
              </div>

              {/* Checkbox State */}
              <div className="shrink-0 pl-0.5">
                <span className={`material-symbols-outlined text-lg ${isThisChecked ? 'text-[#6091C3]' : 'text-white/20'}`}>
                  {isThisChecked ? 'check_box' : 'check_box_outline_blank'}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
