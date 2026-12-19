import React, { useEffect, useRef, useState } from 'react'

const CROP_PRESETS = [
  { id: 'banner', label: 'Wide Banner (3:1)', ratio: 3 / 1, outW: 540, outH: 180 },
  { id: 'compact', label: 'Compact (16:9)', ratio: 16 / 9, outW: 480, outH: 270 },
  { id: 'square', label: 'Square Emblem (1:1)', ratio: 1 / 1, outW: 360, outH: 360 },
  { id: 'original', label: 'Original Fit', ratio: null, outW: 480, outH: null },
]

function computeOutputDims(img, presetId, rotationDeg) {
  if (!img) return { outW: 480, outH: 180 }
  const activePreset = CROP_PRESETS.find((p) => p.id === presetId) || CROP_PRESETS[0]
  if (activePreset.ratio) {
    return { outW: activePreset.outW, outH: activePreset.outH }
  }
  const swapped = rotationDeg % 180 !== 0
  const natW = swapped ? img.naturalHeight : img.naturalWidth
  const natH = swapped ? img.naturalWidth : img.naturalHeight
  const aspect = Math.max(0.25, Math.min(4, natW / Math.max(1, natH)))
  const outW = 480
  const outH = Math.max(120, Math.round(outW / aspect))
  return { outW, outH }
}

function drawCroppedCanvas(ctx, img, outW, outH, zoom, offsetX, offsetY, rotationDeg) {
  ctx.clearRect(0, 0, outW, outH)
  ctx.save()
  ctx.translate(outW / 2 + offsetX * outW, outH / 2 + offsetY * outH)
  if (rotationDeg) {
    ctx.rotate((rotationDeg * Math.PI) / 180)
  }

  const swapped = rotationDeg % 180 !== 0
  const imgW = swapped ? img.naturalHeight : img.naturalWidth
  const imgH = swapped ? img.naturalWidth : img.naturalHeight

  const coverScale = Math.max(outW / imgW, outH / imgH)
  const containScale = Math.min(outW / imgW, outH / imgH)
  // Start slightly toward contain so edges aren't forcefully lost at 1x, scale up smoothly with zoom
  const baseScale = containScale + (coverScale - containScale) * 0.25
  const finalScale = baseScale * zoom

  const drawW = img.naturalWidth * finalScale
  const drawH = img.naturalHeight * finalScale
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()
}

/**
 * Interactive Logo Crop & Frame Modal before uploading PNG/JPG (or optional vector SVG direct upload).
 */
export default function LogoCropModal({
  file,
  maxBytes = 2 * 1024 * 1024,
  navPreviewColor = '#0213B2',
  uploading = false,
  onCancel,
  onConfirmUpload,
}) {
  const previewCanvasRef = useRef(null)
  const dragStartRef = useRef(null)

  const [imgObj, setImgObj] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [presetId, setPresetId] = useState('banner')
  const [zoom, setZoom] = useState(1)
  const [rotationDeg, setRotationDeg] = useState(0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [navbarPreviewUrl, setNavbarPreviewUrl] = useState('')

  const isSvg = Boolean(
    file &&
    ((file.name || '').toLowerCase().endsWith('.svg') ||
      (file.type || '').toLowerCase().includes('svg'))
  )

  useEffect(() => {
    if (!file) {
      setImgObj(null)
      setNavbarPreviewUrl('')
      return undefined
    }
    setLoadError('')
    setImgObj(null)
    setNavbarPreviewUrl('')
    setZoom(1)
    setRotationDeg(0)
    setOffset({ x: 0, y: 0 })

    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImgObj(img)
      if (img.naturalWidth && img.naturalHeight) {
        const aspect = img.naturalWidth / img.naturalHeight
        if (Math.abs(aspect - 1) < 0.22) {
          setPresetId('square')
        } else if (aspect >= 2.1) {
          setPresetId('banner')
        } else {
          setPresetId('compact')
        }
      }
    }
    img.onerror = () => {
      setLoadError('Could not decode image preview. Please choose another PNG, JPG, or SVG file.')
      setImgObj(null)
    }
    img.src = objectUrl

    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  useEffect(() => {
    const canvas = previewCanvasRef.current
    if (!canvas || !imgObj) return
    const { outW, outH } = computeOutputDims(imgObj, presetId, rotationDeg)
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawCroppedCanvas(ctx, imgObj, outW, outH, zoom, offset.x, offset.y, rotationDeg)
    try {
      setNavbarPreviewUrl(canvas.toDataURL('image/png'))
    } catch {
      setNavbarPreviewUrl('')
    }
  }, [imgObj, presetId, zoom, offset, rotationDeg])

  if (!file) return null

  const handlePointerDown = (e) => {
    if (!imgObj) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: offset.x,
      startY: offset.y,
      rect: e.currentTarget.getBoundingClientRect(),
    }
  }

  const handlePointerMove = (e) => {
    const drag = dragStartRef.current
    if (!drag) return
    const dx = (e.clientX - drag.clientX) / Math.max(1, drag.rect.width)
    const dy = (e.clientY - drag.clientY) / Math.max(1, drag.rect.height)
    setOffset({
      x: Math.max(-0.85, Math.min(0.85, drag.startX + dx)),
      y: Math.max(-0.85, Math.min(0.85, drag.startY + dy)),
    })
  }

  const handlePointerUp = () => {
    dragStartRef.current = null
  }

  const handleConfirmCroppedPng = () => {
    if (!imgObj) return
    const { outW, outH } = computeOutputDims(imgObj, presetId, rotationDeg)
    const exportCanvas = document.createElement('canvas')
    exportCanvas.width = outW
    exportCanvas.height = outH
    const ctx = exportCanvas.getContext('2d')
    if (!ctx) return
    drawCroppedCanvas(ctx, imgObj, outW, outH, zoom, offset.x, offset.y, rotationDeg)

    exportCanvas.toBlob((blob) => {
      if (!blob) {
        setLoadError('Failed to encode cropped PNG image.')
        return
      }
      if (blob.size > maxBytes) {
        setLoadError('Cropped image still exceeds maximum allowed upload size.')
        return
      }
      const baseName = (file.name || 'workshop-logo').replace(/\.[^.]+$/, '')
      const croppedFile = new File([blob], `${baseName}-cropped.png`, { type: 'image/png' })
      void onConfirmUpload(croppedFile)
    }, 'image/png')
  }

  const handleDirectSvgUpload = () => {
    if (file.size > maxBytes) {
      setLoadError('SVG file exceeds maximum allowed upload size.')
      return
    }
    void onConfirmUpload(file)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logo-crop-modal-title"
    >
      <div
        data-preserve-white="true"
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-2xl p-6 text-[#1E293B] dark:text-[#F8FAFC] space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200 dark:border-[#282A3A]">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2563EB] dark:text-[#93C5FD]">
              Logo Framing &amp; Crop Studio
            </span>
            <h2 id="logo-crop-modal-title" className="text-lg font-extrabold tracking-tight">
              Adjust Workshop Logo Before Upload
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Choose a crop frame, drag the image to reposition, and zoom so your logo fits cleanly with zero dark margins.
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="p-2 rounded-xl border border-slate-200 dark:border-[#282A3A] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close crop dialog"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Aspect / Frame Presets */}
        <div className="flex flex-wrap gap-2">
          {CROP_PRESETS.map((preset) => {
            const active = preset.id === presetId
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setPresetId(preset.id)
                  setOffset({ x: 0, y: 0 })
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'bg-slate-50 dark:bg-[#1B1D28] border-slate-200 dark:border-[#282A3A] text-[#475569] dark:text-[#CBD5E1] hover:border-[#2563EB]'
                }`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>

        {/* Interactive Crop Canvas */}
        <div className="space-y-2">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full rounded-xl border-2 border-dashed border-[#2563EB]/60 overflow-hidden flex items-center justify-center p-4 cursor-grab active:cursor-grabbing select-none"
            style={{
              backgroundImage:
                'linear-gradient(45deg, rgba(148,163,184,0.14) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.14) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.14) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.14) 75%)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}
          >
            {imgObj ? (
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-[220px] rounded-lg border border-slate-400/50 shadow-sm pointer-events-none"
              />
            ) : (
              <div className="py-12 text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
                {loadError || 'Preparing image...'}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-3 flex-1 min-w-[200px] text-xs font-semibold">
              <span>Zoom ({zoom.toFixed(2)}x)</span>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-[#2563EB] cursor-pointer"
              />
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-xs font-bold hover:border-[#2563EB] cursor-pointer"
              >
                Rotate 90°
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1)
                  setRotationDeg(0)
                  setOffset({ x: 0, y: 0 })
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-xs font-semibold hover:border-[#2563EB] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Navbar Live Strip Preview */}
        {navbarPreviewUrl && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] block">
              Navbar Result Preview:
            </span>
            <div
              className="h-14 rounded-xl px-4 flex items-center gap-3 border border-black/10"
              style={{ backgroundColor: navPreviewColor }}
            >
              <img
                src={navbarPreviewUrl}
                alt="Navbar crop preview"
                className="h-10 w-auto max-w-[180px] object-contain"
              />
            </div>
          </div>
        )}

        {loadError && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{loadError}</p>
        )}

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#282A3A]">
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] text-xs font-bold hover:border-slate-400 cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          {isSvg && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleDirectSvgUpload}
              className="px-4 py-2 rounded-xl border border-[#2563EB] text-[#2563EB] dark:text-[#93C5FD] text-xs font-bold hover:bg-[#2563EB]/10 cursor-pointer disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : 'Upload Vector SVG Directly'}
            </button>
          )}
          <button
            type="button"
            disabled={uploading || !imgObj}
            onClick={handleConfirmCroppedPng}
            className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-60"
          >
            {uploading ? 'Uploading...' : 'Crop & Upload Logo'}
          </button>
        </div>
      </div>
    </div>
  )
}
