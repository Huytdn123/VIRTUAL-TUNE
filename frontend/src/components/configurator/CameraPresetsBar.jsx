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
  isLightTheme = false,
}) {
  const PRESET_VIEWS = [
    { label: 'Front 3/4', cam: [3.6, 1.5, 4.3] },
    { label: 'Side',      cam: [5.1, 1.0, 0.08] },
    { label: 'Rear 3/4',  cam: [-3.6, 1.5, -4.3] },
    { label: 'Front',     cam: [0, 1.05, 4.8] },
    { label: 'Rear',      cam: [0, 1.1, -4.8] },
    { label: 'Top Down',  cam: [0, 6.2, 0.3] },
  ]

  return (
    <div
      data-preserve-white={isLightTheme ? 'true' : undefined}
      style={{
        scrollbarWidth: 'none',
        backgroundColor: isLightTheme ? 'rgba(255, 255, 255, 0.94)' : 'rgba(13, 15, 24, 0.94)',
      }}
      className={`absolute ${bottomOffsetClass} left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md border shadow-xl max-w-[92vw] overflow-x-auto transition-all duration-200 ${
        isLightTheme ? 'border-slate-300 text-slate-900' : 'border-white/20 text-white'
      }`}
    >
      {PRESET_VIEWS.map(view => {
        const isActive = activePreset === view.label
        return (
          <button
            key={view.label}
            type="button"
            onClick={() => onSelectPreset?.(view.cam, view.label)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap border ${
              isActive
                ? 'bg-[#0213B2] text-white border-[#6091C3] shadow-sm'
                : isLightTheme
                  ? 'border-transparent text-slate-700 hover:text-slate-950 hover:bg-slate-200/80'
                  : 'border-transparent text-slate-300 hover:text-white hover:bg-white/10'
            }`}
            data-preserve-white={!isLightTheme && isActive ? 'true' : undefined}
          >
            {view.label}
          </button>
        )
      })}

      {(onToggleLights || onToggleAutoRotate) && (
        <div className={`w-px h-4 mx-0.5 shrink-0 ${isLightTheme ? 'bg-slate-300' : 'bg-white/20'}`} />
      )}

      {onToggleLights && (
        <button
          type="button"
          onClick={onToggleLights}
          title="Toggle Headlights & Taillights"
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap border ${
            lightsOn
              ? isLightTheme
                ? 'bg-amber-100 text-amber-800 border-amber-400'
                : 'bg-amber-500/20 text-amber-300 border-amber-400/50'
              : isLightTheme
                ? 'border-transparent text-slate-700 hover:text-slate-950 hover:bg-slate-200/80'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-white/10'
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
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap border ${
            autoRotate
              ? isLightTheme
                ? 'bg-[#0213B2] text-white border-[#0213B2]'
                : 'bg-[#0213B2]/45 text-[#93C5FD] border-[#6091C3]/60'
              : isLightTheme
                ? 'border-transparent text-slate-700 hover:text-slate-950 hover:bg-slate-200/80'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <span className="material-symbols-outlined text-xs">360</span>
          <span>Spin</span>
        </button>
      )}
    </div>
  )
}

