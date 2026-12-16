import React from 'react'

/**
 * CameraPresetsBar - Presentational component for camera angle switching buttons & studio toggles
 * Snaps camera smoothly to pre-configured angles and toggles headlights / turntable auto-rotate
 */
export default function CameraPresetsBar({
  onSelectPreset,
  activePreset = null,
  bottomOffsetClass = 'bottom-4',
  lightsOn = false,
  onToggleLights,
  autoRotate = false,
  onToggleAutoRotate,
}) {
  const PRESET_VIEWS = [
    { label: 'Front 3/4', cam: [4.6, 1.9, 5.5] },
    { label: 'Side',      cam: [6.6, 1.15, 0.08] },
    { label: 'Rear 3/4',  cam: [-4.6, 1.9, -5.5] },
    { label: 'Front',     cam: [0, 1.3, 6.2] },
    { label: 'Top Down',  cam: [0, 8.0, 0.2] },
  ]

  return (
    <div
      style={{ scrollbarWidth: 'none', backgroundColor: 'rgba(13, 14, 22, 0.92)' }}
      className={`absolute ${bottomOffsetClass} left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md border border-white/15 shadow-xl max-w-[92vw] overflow-x-auto transition-all duration-200`}
    >
      {PRESET_VIEWS.map(view => {
        const isActive = activePreset === view.label
        return (
          <button
            key={view.label}
            type="button"
            onClick={() => onSelectPreset?.(view.cam, view.label)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-white/55 hover:text-white hover:bg-white/10'
            }`}
          >
            {view.label}
          </button>
        )
      })}

      {(onToggleLights || onToggleAutoRotate) && (
        <div className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
      )}

      {onToggleLights && (
        <button
          type="button"
          onClick={onToggleLights}
          title="Toggle Headlights & Taillights"
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
            lightsOn
              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
              : 'text-white/55 hover:text-white hover:bg-white/10'
          }`}
        >
          <span className="material-symbols-outlined text-xs">light_mode</span>
          <span>Lights</span>
        </button>
      )}

      {onToggleAutoRotate && (
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title="Toggle 360° Turntable Rotation"
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
            autoRotate
              ? 'bg-[#0213B2]/40 text-[#93C5FD] border border-[#6091C3]/50'
              : 'text-white/55 hover:text-white hover:bg-white/10'
          }`}
        >
          <span className="material-symbols-outlined text-xs">360</span>
          <span>Spin</span>
        </button>
      )}
    </div>
  )
}

