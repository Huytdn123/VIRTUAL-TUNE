import React from 'react'

/**
 * StudioFloatingOverlays - Lightweight edge HUD controls modeled after 3DTuning:
 * Top-Left Garage/Switcher/Specs pill, Top-Right Parts Used & Save/Quote actions,
 * Left 4-Mode Dock, Right Action Toggles (Before/After, Auto-Cam, Lights, Spin, Snapshot, Reset).
 */
export default function StudioFloatingOverlays({
  activeCar,
  carList = [],
  selectedModelId,
  onSelectModel,
  onNavigateCars,
  // Top-right manifest & actions
  totalEstimatedCost = 0,
  optionsTotal = 0,
  selectedParts = [],
  selectedWheel,
  selectedBodykit,
  selectedSpoiler,
  brakeDiscStyle = 'OEM',
  rideHeightMm = 0,
  wheelOffsetMm = 0,
  onRemovePart,
  onOpenSaveModal,
  onGetQuote,
  // Left Dock modes
  activeDock,
  shelfOpen,
  onToggleDock,
  // Right Studio toggles
  isLightTheme = false,
  compareStock = false,
  onToggleCompareStock,
  autoCamEnabled = true,
  onToggleAutoCam,
  lightsOn = false,
  onToggleLights,
  autoRotate = false,
  onToggleAutoRotate,
  onTakeSnapshot,
  onResetAll,
  // Popovers
  showModelDrawer,
  onToggleModelDrawer,
  showPartsManifest,
  onTogglePartsManifest,
  showSpecsCard,
  onToggleSpecsCard,
  specsTab,
  onSpecsTabChange,
}) {
  const LEFT_MODES = [
    { id: 'paint', icon: 'palette', label: 'Paint' },
    { id: 'parts', icon: 'build', label: 'Parts' },
    { id: 'stance', icon: 'tune', label: 'Stance' },
    { id: 'scene', icon: 'photo_camera', label: 'Studio' },
  ]

  const modCount =
    selectedParts.length +
    (brakeDiscStyle !== 'OEM' ? 1 : 0) +
    (rideHeightMm !== 0 || wheelOffsetMm !== 0 ? 1 : 0)

  const glassPill = 'bg-[#0e1018]/90 text-white border-white/15 shadow-xl'

  return (
    <>
      {/* ── RESPONSIVE TOP HUD ROW (Wraps cleanly below 1024px, Zero Overlap) ─ */}
      <div className="absolute top-3 inset-x-3 z-30 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        {/* TOP-LEFT: GARAGE BACK + CAR SWITCHER + SPECS PILL */}
        <div className="flex flex-col items-start gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onNavigateCars}
              title="Back to Vehicle Catalog (/cars)"
              className={`px-2.5 py-2 rounded-xl backdrop-blur-md border flex items-center gap-1.5 text-xs font-bold hover:border-[#6091C3] transition-all cursor-pointer ${glassPill}`}
            >
              <span className="material-symbols-outlined text-base text-[#93C5FD]">garage_home</span>
              <span className="hidden sm:inline">Garage</span>
            </button>

            <button
              type="button"
              onClick={onToggleModelDrawer}
              className={`px-3 py-1.5 rounded-xl backdrop-blur-md border flex items-center gap-2 text-left hover:border-[#6091C3] transition-all cursor-pointer ${glassPill}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                style={{ backgroundColor: activeCar?.accentColor || '#0213B2' }}
              />
              <div className="min-w-0">
                <span className="text-xs font-black uppercase tracking-wide block leading-tight truncate max-w-[165px] sm:max-w-[230px]">
                  {activeCar?.brand} {activeCar?.model}
                </span>
                <span className="text-[9.5px] font-mono text-white/60 block leading-tight">
                  {activeCar?.year} · PCD {activeCar?.stockBoltPattern || '5x120'}
                </span>
              </div>
              <span className="material-symbols-outlined text-base text-white/55">
                {showModelDrawer ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSpecsCard}
              className={`px-2.5 py-2 rounded-xl backdrop-blur-md border flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer ${
                showSpecsCard
                  ? 'bg-[#0213B2] text-white border-[#6091C3]'
                  : `${glassPill} hover:border-[#6091C3]`
              }`}
            >
              <span className="material-symbols-outlined text-sm">speed</span>
              <span className="hidden sm:inline">Specs</span>
            </button>
          </div>

          {/* Quick Car Switcher Popover (offset clear of Left Dock) */}
          {showModelDrawer && (
            <div className="w-80 max-h-72 overflow-y-auto rounded-2xl bg-[#10121b]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-2 space-y-1 sm:ml-20 z-40">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-white/50">
                  Quick Switch Vehicle ({carList.length})
                </span>
                <button
                  type="button"
                  onClick={onNavigateCars}
                  className="text-[10px] font-bold text-[#93C5FD] hover:underline cursor-pointer"
                >
                  Full Catalog →
                </button>
              </div>
              {carList.map(car => {
                const active = selectedModelId === car.id || selectedModelId === car.slug
                return (
                  <button
                    key={car.slug}
                    type="button"
                    onClick={() => onSelectModel?.(car)}
                    className={`w-full p-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active ? 'bg-[#0213B2]/30 border-[#6091C3] text-white' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/90'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-3 h-3 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: car.defaultBody }} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{car.brand} {car.model}</p>
                        <p className="text-[9.5px] font-mono text-white/50 truncate">{car.year} · {car.stockBoltPattern}</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 shrink-0">${(car.price || 0).toLocaleString()}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Floating Technical Specs & Fitment Overlay (offset clear of Left Dock) */}
          {showSpecsCard && activeCar && (
            <div className="w-80 rounded-2xl bg-[#10121b]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-3 space-y-2.5 sm:ml-20 z-40">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  {activeCar.brand} {activeCar.model} Specs
                </span>
                <button
                  type="button"
                  onClick={onToggleSpecsCard}
                  className="text-white/50 hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>

              {activeCar.specs && (
                <>
                  <div className="flex gap-1 p-0.5 rounded-lg bg-white/5">
                    {Object.keys(activeCar.specs).map(k => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => onSpecsTabChange?.(k)}
                        className={`flex-1 py-1 rounded-md text-[9.5px] font-bold uppercase cursor-pointer ${
                          specsTab === k ? 'bg-[#0213B2] text-white' : 'text-white/50 hover:text-white'
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                    {(activeCar.specs[specsTab] || []).map(row => (
                      <div key={row.label} className="flex justify-between text-[10.5px] py-1 border-b border-white/10 last:border-0">
                        <span className="text-white/55">{row.label}</span>
                        <span className="text-white font-mono font-semibold text-right">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: PARTS USED MANIFEST + PRICE + SAVE & QUOTE */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto ml-auto">
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <button
              type="button"
              onClick={onTogglePartsManifest}
              className="px-3 py-2 rounded-xl bg-[#0213B2]/95 hover:bg-[#0115BC] border border-[#6091C3]/60 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-sm">receipt_long</span>
              <span>Parts Used</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono leading-none">
                {modCount}
              </span>
            </button>

            <div className={`px-3 py-1.5 rounded-xl backdrop-blur-md border flex items-center gap-2 ${glassPill}`}>
              <div className="text-right leading-tight hidden sm:block">
                <span className="text-[9px] font-mono text-white/50 uppercase block">Est. Build</span>
                <span className="text-xs font-black font-mono text-emerald-400">
                  ${totalEstimatedCost.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSaveModal}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title="Save & Share Build Link"
              >
                <span className="material-symbols-outlined text-sm text-[#93C5FD]">bookmark_add</span>
                <span className="hidden md:inline">Save / Share</span>
              </button>
              <button
                type="button"
                onClick={onGetQuote}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Quote</span>
                <span className="material-symbols-outlined text-xs">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Parts Used Popover (offset sm:mr-20 so it NEVER overlaps Right Dock!) */}
          {showPartsManifest && (
            <div className="w-80 rounded-2xl bg-[#10121b]/95 backdrop-blur-xl border border-white/15 shadow-2xl p-3 space-y-2 sm:mr-20 z-40">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-white">Installed Build Manifest</h4>
                  <p className="text-[10px] font-mono text-emerald-400">
                    {optionsTotal > 0 ? `+$${optionsTotal.toLocaleString()} aftermarket parts` : 'Factory OEM Configuration'}
                  </p>
                </div>
                <button type="button" onClick={onTogglePartsManifest} className="text-white/50 hover:text-white cursor-pointer">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {selectedParts.length === 0 && brakeDiscStyle === 'OEM' && rideHeightMm === 0 && wheelOffsetMm === 0 ? (
                  <p className="text-[11px] text-white/50 py-4 text-center font-mono">
                    No aftermarket parts added yet. Open Parts or Stance on the left!
                  </p>
                ) : (
                  <>
                    {selectedParts.map((part, i) => (
                      <div key={part.sku || i} className="p-2 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[9px] font-mono text-[#93C5FD] uppercase block">{part.category}</span>
                          <span className="text-[11px] font-bold text-white truncate block">{part.name || part.partName}</span>
                          <span className="text-[10px] font-mono text-white/55">+${(part.priceUsd || 0).toLocaleString()}</span>
                        </div>
                        {onRemovePart && (
                          <button
                            type="button"
                            onClick={() => onRemovePart(part)}
                            className="p-1 rounded-md text-white/50 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            title="Remove part"
                          >
                            <span className="material-symbols-outlined text-sm">close</span>
                          </button>
                        )}
                      </div>
                    ))}
                    {brakeDiscStyle !== 'OEM' && (
                      <div className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono text-white/90 flex justify-between">
                        <span>Brake Rotor Spec</span>
                        <span className="text-[#93C5FD]">{brakeDiscStyle}</span>
                      </div>
                    )}
                    {(rideHeightMm !== 0 || wheelOffsetMm !== 0) && (
                      <div className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono text-white/90 flex justify-between">
                        <span>Stance Tuning</span>
                        <span className="text-[#93C5FD]">{rideHeightMm}mm · +{wheelOffsetMm}mm</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── LEFT VERTICAL DOCK (4 MODE BUTTONS — 3DTuning style) ──────────── */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
        {LEFT_MODES.map(mode => {
          const isActive = shelfOpen && activeDock === mode.id
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onToggleDock(mode.id)}
              className={`w-14 sm:w-16 py-2.5 px-1 rounded-xl backdrop-blur-md border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                isActive
                  ? 'bg-white text-[#0b0c12] border-white shadow-xl scale-105'
                  : `${glassPill} hover:border-[#6091C3] hover:scale-105`
              }`}
            >
              <span className="material-symbols-outlined text-lg">{mode.icon}</span>
              <span className="text-[10px] font-black uppercase tracking-wider leading-none">{mode.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── RIGHT VERTICAL ACTION DOCK (BEFORE/AFTER, AUTO-CAM, LIGHTS...) ─ */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
        {[
          {
            id: 'compare',
            icon: 'compare',
            label: compareStock ? 'Stock On' : 'Stock vs Mod',
            active: compareStock,
            dot: compareStock ? 'bg-amber-400' : 'bg-white/25',
            onClick: onToggleCompareStock,
          },
          {
            id: 'autocam',
            icon: 'videocam',
            label: 'Auto Cam',
            active: autoCamEnabled,
            dot: autoCamEnabled ? 'bg-emerald-400' : 'bg-rose-400',
            onClick: onToggleAutoCam,
          },
          {
            id: 'lights',
            icon: 'light_mode',
            label: 'Lights',
            active: lightsOn,
            dot: lightsOn ? 'bg-amber-400' : 'bg-white/25',
            onClick: onToggleLights,
          },
          {
            id: 'spin',
            icon: '360',
            label: '360° Spin',
            active: autoRotate,
            dot: autoRotate ? 'bg-[#6091C3]' : 'bg-white/25',
            onClick: onToggleAutoRotate,
          },
          {
            id: 'snapshot',
            icon: 'photo_camera',
            label: 'Snapshot',
            active: false,
            dot: null,
            onClick: onTakeSnapshot,
          },
          {
            id: 'reset',
            icon: 'restart_alt',
            label: 'Reset',
            active: false,
            dot: null,
            onClick: onResetAll,
          },
        ].map(btn => (
          <button
            key={btn.id}
            type="button"
            onClick={btn.onClick}
            title={btn.label}
            className={`w-14 sm:w-[68px] py-2 px-1 rounded-xl backdrop-blur-md border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer relative ${
              btn.active
                ? 'bg-[#0213B2] text-white border-[#6091C3] shadow-lg'
                : `${glassPill} hover:border-[#6091C3]`
            }`}
          >
            {btn.dot && <span className={`w-4 h-0.5 rounded-full mb-0.5 ${btn.dot}`} />}
            <span className="material-symbols-outlined text-base">{btn.icon}</span>
            <span className="text-[9px] font-bold tracking-tight leading-tight text-center">{btn.label}</span>
          </button>
        ))}
      </div>
    </>
  )
}
