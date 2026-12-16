import React from 'react'

function resolveWheelSummary(selectedWheel, activeCar) {
  if (!selectedWheel) {
    const sizeSuffix = activeCar.stockWheelSizeInch ? ` ${activeCar.stockWheelSizeInch}"` : ''
    return `${activeCar.brand} OEM${sizeSuffix}`
  }
  if (selectedWheel.includes('BBS-CHR')) return 'BBS CH-R 19"'
  if (selectedWheel.includes('BBS-FIR')) return 'BBS FI-R'
  if (selectedWheel.includes('TE37')) return 'TE37 Ultra 20"'
  return 'WORK VS-XX 19"'
}

function resolveSpoilerSummary(selectedSpoiler) {
  if (!selectedSpoiler) return 'OEM Clean Decklid'
  if (/ducktail/i.test(selectedSpoiler)) return 'M-Performance Ducktail'
  if (selectedSpoiler === 'VOR-CF-AERO-992') return 'Vorsteiner Carbon Wing'
  return 'Carbon Aero GT Wing'
}

function SaveBuildForm({
  activeCar,
  buildNameInput,
  onBuildNameChange,
  onSaveBuild,
  onClose,
  savingBuild,
  totalEstimatedCost,
  bodyColor,
  selectedBody,
  interiorColor,
  selectedInterior,
  selectedWheel,
  selectedSpoiler,
  isLightTheme = false,
}) {
  const wheelSummary = resolveWheelSummary(selectedWheel, activeCar)
  const spoilerSummary = resolveSpoilerSummary(selectedSpoiler)
  const labelText = isLightTheme ? 'text-slate-700' : 'text-slate-200'
  const mutedText = isLightTheme ? 'text-slate-600' : 'text-slate-300'
  const cardSurface = isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.04] border-white/10'
  const subCell = isLightTheme ? 'bg-white border-slate-200' : 'bg-white/5 border-white/10'

  return (
    <form onSubmit={onSaveBuild} className="space-y-4">
      <div>
        <label htmlFor="save-build-name-input" className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${labelText}`}>
          Build Configuration Name
        </label>
        <input
          id="save-build-name-input"
          type="text"
          value={buildNameInput}
          onChange={(e) => onBuildNameChange?.(e.target.value)}
          placeholder={`e.g. ${activeCar.brand} ${activeCar.model} Track Spec`}
          maxLength={60}
          className={`w-full px-3.5 py-2.5 rounded-lg border text-xs outline-none transition-all ${
            isLightTheme
              ? 'bg-slate-50 border-slate-300 focus:border-[#0213B2] text-slate-900 placeholder:text-slate-400'
              : 'bg-white/5 border-white/15 focus:border-[#60A5FA] text-white placeholder:text-slate-400'
          }`}
        />
      </div>

      {/* Build Spec Summary Badges */}
      <div className={`p-3 rounded-xl border space-y-2 ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>3D Build Specifications</p>
          <span className={`text-[11px] font-mono font-bold ${isLightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>${totalEstimatedCost.toLocaleString()}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className={`p-2 rounded-lg border flex items-center gap-2 ${subCell}`} data-preserve-white={isLightTheme ? 'true' : undefined}>
            <div className={`w-4 h-4 rounded-full border shrink-0 ${isLightTheme ? 'border-slate-400' : 'border-white/30'}`} style={{ backgroundColor: bodyColor }} />
            <div className="min-w-0">
              <span className={`text-[8px] block leading-none ${mutedText}`}>Paint</span>
              <span className="text-[10px] font-bold truncate block mt-0.5">{selectedBody?.name}</span>
            </div>
          </div>
          <div className={`p-2 rounded-lg border flex items-center gap-2 ${subCell}`} data-preserve-white={isLightTheme ? 'true' : undefined}>
            <div className={`w-4 h-4 rounded-full border shrink-0 ${isLightTheme ? 'border-slate-400' : 'border-white/30'}`} style={{ backgroundColor: interiorColor }} />
            <div className="min-w-0">
              <span className={`text-[8px] block leading-none ${mutedText}`}>Interior</span>
              <span className="text-[10px] font-bold truncate block mt-0.5">{selectedInterior?.name}</span>
            </div>
          </div>
          <div className={`p-2 rounded-lg border flex items-center gap-2 ${subCell}`} data-preserve-white={isLightTheme ? 'true' : undefined}>
            <span className={`material-symbols-outlined text-sm shrink-0 ${isLightTheme ? 'text-[#0213B2]' : 'text-[#6091C3]'}`}>adjust</span>
            <div className="min-w-0">
              <span className={`text-[8px] block leading-none ${mutedText}`}>Wheels</span>
              <span className="text-[10px] font-bold truncate block mt-0.5">{wheelSummary}</span>
            </div>
          </div>
          <div className={`p-2 rounded-lg border flex items-center gap-2 ${subCell}`} data-preserve-white={isLightTheme ? 'true' : undefined}>
            <span className={`material-symbols-outlined text-sm shrink-0 ${isLightTheme ? 'text-[#0213B2]' : 'text-[#6091C3]'}`}>air</span>
            <div className="min-w-0">
              <span className={`text-[8px] block leading-none ${mutedText}`}>Aero & Wing</span>
              <span className="text-[10px] font-bold truncate block mt-0.5">{spoilerSummary}</span>
            </div>
          </div>
        </div>
      </div>

      <p className={`text-[11px] leading-relaxed ${mutedText}`}>
        This custom build is permanently stored in the database. You can share this link to reproduce this exact 3D specification.
      </p>

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all border ${
            isLightTheme
              ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
              : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
          }`}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={savingBuild}
          className="flex-1 py-2.5 px-3 rounded-lg bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-lg disabled:opacity-50"
        >
          {savingBuild ? (
            <>
              <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
              <span>Saving to DB...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-sm">cloud_upload</span>
              <span>Save & Generate Link</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

function SavedBuildSuccessView({
  savedBuildData,
  copiedLink,
  onCopyShareLink,
  isCurrentConfigSaved,
  onCreateNewCode,
  onRequestQuote,
  onClose,
  isLightTheme = false,
}) {
  const mutedText = isLightTheme ? 'text-slate-600' : 'text-slate-300'
  return (
    <div className="space-y-4">
      {/* Success Alert */}
      <div className={`p-3 rounded-xl border flex items-center gap-3 ${
        isLightTheme ? 'bg-emerald-50 border-emerald-300' : 'bg-emerald-500/10 border-emerald-500/30'
      }`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
          isLightTheme ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-500/20 text-emerald-400'
        }`}>
          <span className="material-symbols-outlined text-lg">check_circle</span>
        </div>
        <div>
          <p className={`text-xs font-bold ${isLightTheme ? 'text-emerald-800' : 'text-emerald-300'}`}>Build Saved Successfully!</p>
          <p className={`text-[10px] ${isLightTheme ? 'text-emerald-700' : 'text-emerald-300/80'}`}>{savedBuildData.buildName}</p>
        </div>
      </div>

      {/* Share Code Card */}
      <div className={`p-3.5 rounded-xl border space-y-2 ${
        isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.03] border-white/10'
      }`}>
        <span className={`text-[10px] font-bold uppercase tracking-widest block ${mutedText}`}>
          Permanent Share Code
        </span>
        <div className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
          isLightTheme ? 'bg-white border-slate-300' : 'bg-black/40 border-white/10'
        }`} data-preserve-white={isLightTheme ? 'true' : undefined}>
          <span className={`text-base font-black font-mono tracking-wider ${isLightTheme ? 'text-[#0213B2]' : 'text-[#93C5FD]'}`}>
            {savedBuildData.shareCode}
          </span>
          <span className={`text-[10px] uppercase ${mutedText}`}>Database Verified</span>
        </div>
      </div>

      {/* Share Link Input */}
      <div>
        <label htmlFor="save-build-share-url" className={`block text-[10px] font-bold mb-1.5 uppercase tracking-wider ${mutedText}`}>
          Shareable 3D Build URL
        </label>
        <div className="flex gap-2">
          <input
            id="save-build-share-url"
            type="text"
            readOnly
            value={`${window.location.origin}/configurator?share=${savedBuildData.shareCode}`}
            className={`flex-1 px-3 py-2 rounded-lg border text-[11px] font-mono select-all outline-none ${
              isLightTheme ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-black/40 border-white/10 text-white'
            }`}
          />
          <button
            type="button"
            onClick={onCopyShareLink}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
              copiedLink
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0213B2] hover:bg-[#0115BC] text-white shadow-sm'
            }`}
          >
            <span className="material-symbols-outlined text-sm">
              {copiedLink ? 'check' : 'content_copy'}
            </span>
            <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>

      {/* Reuse Indicator and Fork button */}
      <div className={`flex items-center justify-between p-2.5 rounded-xl border text-[11px] ${
        isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.04] border-white/10'
      }`}>
        <span className={`font-medium flex items-center gap-1.5 ${isLightTheme ? 'text-emerald-700' : 'text-emerald-400'}`}>
          <span className="material-symbols-outlined text-sm">verified</span>
          <span>{isCurrentConfigSaved ? 'Current build link active' : 'Build registered in DB'}</span>
        </span>
        <button
          type="button"
          onClick={onCreateNewCode}
          className={`font-bold hover:underline transition-all ${isLightTheme ? 'text-[#0213B2]' : 'text-[#93C5FD] hover:text-white'}`}
        >
          Create new code →
        </button>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => onRequestQuote?.(savedBuildData.shareCode)}
          className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            isLightTheme
              ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-900'
              : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
          }`}
        >
          <span className="material-symbols-outlined text-sm">request_quote</span>
          <span>Request Official Quote</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className={`py-2 px-4 rounded-lg text-xs font-semibold transition-all border ${
            isLightTheme
              ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
              : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
          }`}
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default function SaveBuildModal({
  isOpen,
  isLightTheme = false,
  onClose,
  activeCar,
  savedBuildData,
  buildNameInput,
  onBuildNameChange,
  onSaveBuild,
  savingBuild,
  totalEstimatedCost = 0,
  bodyColor,
  selectedBody,
  interiorColor,
  selectedInterior,
  selectedWheel,
  selectedSpoiler,
  copiedLink,
  onCopyShareLink,
  isCurrentConfigSaved,
  onCreateNewCode,
  onRequestQuote,
}) {
  if (!isOpen || !activeCar) return null

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in ${
      isLightTheme ? 'bg-slate-900/45' : 'bg-black/80'
    }`}>
      <div
        data-preserve-white={isLightTheme ? 'true' : undefined}
        className={`rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative text-left border ${
          isLightTheme ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#12141e] border-white/15 text-white'
        }`}
      >
        {/* Modal Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between ${
          isLightTheme ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-white/[0.02]'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0213B2] flex items-center justify-center text-white shadow-sm">
              <span className="material-symbols-outlined text-lg">tune</span>
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-wide uppercase">Save & Share 3D Build</h3>
              <p className={`text-[10px] ${isLightTheme ? 'text-slate-600' : 'text-slate-300'}`}>{activeCar.name || `${activeCar.brand} ${activeCar.model}`} · Virtual Tune Database</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
              isLightTheme ? 'bg-slate-200/70 hover:bg-slate-300 text-slate-700' : 'bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {savedBuildData ? (
            <SavedBuildSuccessView
              savedBuildData={savedBuildData}
              copiedLink={copiedLink}
              onCopyShareLink={onCopyShareLink}
              isCurrentConfigSaved={isCurrentConfigSaved}
              onCreateNewCode={onCreateNewCode}
              onRequestQuote={onRequestQuote}
              onClose={onClose}
              isLightTheme={isLightTheme}
            />
          ) : (
            <SaveBuildForm
              activeCar={activeCar}
              buildNameInput={buildNameInput}
              onBuildNameChange={onBuildNameChange}
              onSaveBuild={onSaveBuild}
              onClose={onClose}
              savingBuild={savingBuild}
              totalEstimatedCost={totalEstimatedCost}
              bodyColor={bodyColor}
              selectedBody={selectedBody}
              interiorColor={interiorColor}
              selectedInterior={selectedInterior}
              selectedWheel={selectedWheel}
              selectedSpoiler={selectedSpoiler}
              isLightTheme={isLightTheme}
            />
          )}
        </div>
      </div>
    </div>
  )
}
