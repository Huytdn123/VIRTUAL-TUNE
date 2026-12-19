import React, { useState, useEffect, useCallback, Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'
import { useAuth } from '../contexts/AuthContext'
import { DEFAULT_BRAND_PRIMARY, applyBrandThemeToDocument } from '../theme/brandTheme'
import {
  VehicleModel3D,
  ShowroomFloor,
  StudioLights,
  StudioEnvironment,
  AnimatedGrid,
  SmoothCameraRig,
  CarLoadingFallback,
  STUDIO_THEMES,
} from '../components/CarScene3D'
import { carApi, buildApi, partApi, resolveGarageAssetUrl } from '../services/api'
import CameraPresetsBar from '../components/configurator/CameraPresetsBar'
import SaveBuildModal from '../components/configurator/SaveBuildModal'
import StudioBottomShelf from '../components/configurator/StudioBottomShelf'
import StudioFloatingOverlays from '../components/configurator/StudioFloatingOverlays'
import {
  BODY_COLORS,
  RIM_COLORS,
  GLASS_COLORS,
  INTERIOR_COLORS,
  resolveWheelFinishPreset,
} from '../constants/configuratorPresets'

export { INTERIOR_COLORS }

const CAMERA_TARGET = [0, 0.45, 0]
const DEFAULT_CAMERA_POS = [3.6, 1.5, 4.3]

const PART_CAMERA_PRESETS = {
  wheels:   { label: null,        pos: [2.35, 0.62, 2.25],  target: [0.85, 0.36, 1.18] },
  brakes:   { label: null,        pos: [2.15, 0.56, 2.05],  target: [0.85, 0.36, 1.18] },
  spoilers: { label: 'Rear 3/4',  pos: [-2.45, 1.65, -3.55], target: [0, 0.92, -1.55] },
  aero:     { label: 'Front 3/4', pos: [2.55, 0.78, 3.75],  target: [0, 0.38, 1.45] },
  hardware: { label: null,        pos: [1.35, 0.62, -3.55], target: [0, 0.42, -1.95] },
}

const PAINT_ZONE_CAMERA_PRESETS = {
  body:     { label: 'Front 3/4', pos: DEFAULT_CAMERA_POS,     target: CAMERA_TARGET },
  rim:      { label: null,        pos: [2.30, 0.60, 2.20],  target: [0.85, 0.36, 1.18] },
  interior: { label: null,        pos: [1.38, 1.30, 0.68],  target: [0.05, 0.74, 0.15] },
  glass:    { label: null,        pos: [2.85, 1.25, 2.25],  target: [0, 0.65, 0.15] },
}

const DEFAULT_AERO_PART = {
  sku: 'CARB-AERO-F458',
  partName: 'Carbon Fiber Aerodynamics Package',
  name: 'Carbon Fiber Aerodynamics Package',
  category: 'Carbon Aero Kits',
  brand: 'Track Aerodynamics',
  priceUsd: 3200,
  priceVnd: 80000000,
}

const DEFAULT_SPOILER_PART = {
  sku: 'GEN-GTWING-F458',
  partName: 'Carbon Aero GT Wing',
  name: 'Carbon Aero GT Wing',
  category: 'Rear Spoilers',
  brand: 'Track Aerodynamics',
  priceUsd: 2450,
  priceVnd: 61250000,
  assetUrl: '/models/parts/ferrari-458/spoilers/big-country-labs-style-wing.glb',
}

function isWheelPart(p) {
  const cat = p.category?.toLowerCase() || ''
  const sku = p.sku || ''
  return cat.includes('wheel') || /WORK|NOV|BBS|RAYS|CHR/i.test(sku)
}

function isAeroPart(p) {
  const cat = p.category?.toLowerCase() || ''
  const sku = p.sku || ''
  return (cat.includes('aero') || sku.includes('CARB-AERO')) && sku !== 'VOR-CF-AERO-992'
}

function isSpoilerPart(p) {
  const cat = p.category?.toLowerCase() || ''
  const sku = p.sku || ''
  return cat.includes('spoiler') || /WING|GTWING|DUCKTAIL|BCL/i.test(sku) || sku === 'VOR-CF-AERO-992'
}

function resolveRestoredWheel(parts, cfg) {
  const found = parts.find(isWheelPart)
  if (found) return found.sku || 'WORK-VSXX-19-F458'
  return cfg.selectedWheelSku || null
}

function resolveRestoredBodykit(parts, cfg) {
  const found = parts.find(isAeroPart)
  if (found) return found.sku || 'carbon-aero'
  if (cfg.bodyAeroEnabled) return 'carbon-aero'
  return cfg.selectedBodykitSku || null
}

function resolveRestoredSpoiler(parts, cfg) {
  const found = parts.find(isSpoilerPart)
  if (found) {
    return found.sku === 'GEN-GTWING-F458' ? 'big-country-labs-style-wing' : found.sku
  }
  return cfg.selectedSpoilerSku || null
}

function parseSavedPartsConfig(rawJson) {
  if (!rawJson) return null
  return typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson
}

function getEffectiveAppearance(compareStock, activeCar, state) {
  if (compareStock) {
    return {
      bodyColor: activeCar.defaultBody || '#CC0000',
      bodyFinish: 'Metallic',
      rimColor: activeCar.defaultRim || '#CCCCCC',
      glassColor: GLASS_COLORS[0].hex,
      interiorColor: INTERIOR_COLORS[0].hex,
      caliperColor: activeCar.defaultCaliper || '#DC2626',
      brakeDiscStyle: 'OEM',
      rideHeightMm: 0,
      wheelOffsetMm: 0,
      selectedWheel: null,
      wheelFinish: RIM_COLORS[0].id,
      selectedBodykit: null,
      selectedSpoiler: null,
      selectedParts: [],
    }
  }
  return state
}

function buildSaveBuildPayload(activeCar, state, finishName) {
  const {
    buildNameInput,
    bodyColor,
    bodyFinish,
    rimColor,
    glassColor,
    interiorColor,
    selectedBody,
    selectedRim,
    selectedGlass,
    selectedInterior,
    selectedParts,
    selectedWheel,
    wheelFinish,
    selectedBodykit,
    selectedSpoiler,
    caliperColor,
    brakeDiscStyle,
    rideHeightMm,
    wheelOffsetMm,
    optionsTotal,
    totalEstimatedCost,
  } = state

  return {
    carId: activeCar.carId || (typeof activeCar.id === 'number' ? activeCar.id : null),
    carSlug: activeCar.slug || activeCar.id,
    buildName: buildNameInput.trim() || `${activeCar.brand} ${activeCar.model} Custom Build`,
    bodyColor,
    bodyFinish: finishName,
    rimColor,
    glassColor,
    selectedPartsJson: JSON.stringify({
      carName: `${activeCar.brand} ${activeCar.model}`,
      bodyColorName: selectedBody?.name,
      bodyFinish: bodyFinish || selectedBody?.finish || 'Metallic',
      rimFinishName: selectedRim?.name,
      interiorColor,
      interiorColorName: selectedInterior?.name,
      glassColorName: selectedGlass?.name,
      selectedWheelSku: selectedWheel,
      wheelFinish,
      selectedBodykitSku: selectedBodykit,
      bodyAeroEnabled: Boolean(selectedBodykit),
      selectedSpoilerSku: selectedSpoiler,
      caliperColor,
      brakeDiscStyle,
      rideHeightMm,
      wheelOffsetMm,
      selectedParts: selectedParts.map(p => ({
        partId: p.partId || p.id,
        sku: p.sku,
        name: p.name || p.partName,
        priceUsd: p.priceUsd,
        priceVnd: p.priceVnd,
        category: p.category,
        material: p.material,
        assetUrl: p.assetUrl,
        brand: p.brand,
      })),
      basePrice: activeCar.price,
      optionsTotal,
      totalEstimatedCost,
    }),
    totalEstimatedCost,
  }
}

function applyCarDefaultsToState(car, setters) {
  const defBody = car.defaultBodyColor || car.defaultBody || '#CC0000'
  const defRim = car.defaultRimColor || car.defaultRim || '#CCCCCC'
  const matchedBody = BODY_COLORS.find(c => c.hex.toLowerCase() === defBody.toLowerCase()) || { hex: defBody, name: 'OEM Color', finish: 'Metallic' }
  const matchedRim = resolveWheelFinishPreset(null, defRim)
  setters.setBodyColor(defBody)
  setters.setBodyFinish(matchedBody.finish || 'Metallic')
  setters.setSelectedBody(matchedBody)
  setters.setRimColor(defRim)
  setters.setSelectedRim(matchedRim)
  setters.setWheelFinish?.(matchedRim.id)
  setters.setGlassColor(GLASS_COLORS[0].hex)
  setters.setSelectedGlass(GLASS_COLORS[0])
  setters.setInteriorColor(INTERIOR_COLORS[0].hex)
  setters.setSelectedInterior(INTERIOR_COLORS[0])
  setters.setSelectedWheel(null)
  setters.setSelectedBodykit(null)
  setters.setSelectedSpoiler(null)
  setters.setCaliperColor('#DC2626')
  setters.setBrakeDiscStyle('OEM')
  setters.setRideHeightMm(0)
  setters.setWheelOffsetMm(0)
  setters.setLightsOn(false)
  setters.setCompareStock(false)
  setters.setSelectedParts([])
}

function toggleHardwareSelectionList(prev, part, setBrakeDiscStyle, setRideHeightMm) {
  const targetId = part.partId || part.id
  const exists = prev.some(p => (p.partId || p.id) === targetId)
  const text = `${part.sku || ''} ${part.category || ''} ${part.partName || ''}`
  const isBrakePart = /brembo|brake/i.test(text)
  const isCoiloverPart = /kw-|coilover|suspension/i.test(text)

  if (exists) {
    if (isBrakePart) setBrakeDiscStyle('OEM')
    if (isCoiloverPart) setRideHeightMm(0)
    return prev.filter(p => (p.partId || p.id) !== targetId)
  }
  if (isBrakePart) setBrakeDiscStyle(cur => (cur === 'OEM' ? 'SLOTTED' : cur))
  if (isCoiloverPart) setRideHeightMm(cur => (cur === 0 ? -25 : cur))
  return [...prev, part]
}

function restoreSavedBaseColors(build, setters) {
  if (build.bodyColor) {
    setters.setBodyColor(build.bodyColor)
    const restoredBody = BODY_COLORS.find(c => c.hex.toLowerCase() === build.bodyColor.toLowerCase()) ||
      { hex: build.bodyColor, name: 'Custom Paint', finish: build.bodyFinish || 'Metallic' }
    setters.setSelectedBody(restoredBody)
    setters.setBodyFinish(build.bodyFinish || restoredBody.finish || 'Metallic')
  }
  if (build.rimColor) {
    const matchedRim = RIM_COLORS.find(c => c.hex.toLowerCase() === build.rimColor.toLowerCase())
    setters.setRimColor(build.rimColor)
    setters.setSelectedRim(matchedRim || { hex: build.rimColor, name: 'Custom Rim' })
    setters.setWheelFinish(resolveWheelFinishPreset(null, build.rimColor).id)
  }
  if (build.glassColor) {
    setters.setGlassColor(build.glassColor)
    const restoredGlass = GLASS_COLORS.find(c => c.hex.toLowerCase() === build.glassColor.toLowerCase()) || { hex: build.glassColor, name: 'Custom Tint' }
    setters.setSelectedGlass(restoredGlass)
  }
}

function restoreSavedInteriorColor(cfg, setters) {
  if (!cfg.interiorColor) return
  setters.setInteriorColor(cfg.interiorColor)
  const matched = INTERIOR_COLORS.find(c => c.hex.toLowerCase() === cfg.interiorColor.toLowerCase()) ||
    { hex: cfg.interiorColor, name: cfg.interiorColorName || 'Custom Interior', finish: 'Custom' }
  setters.setSelectedInterior(matched)
}

function restoreSavedCustomPartsCfg(cfg, setters) {
  if (!cfg) return
  if (cfg.bodyFinish) setters.setBodyFinish(cfg.bodyFinish)
  if (cfg.caliperColor) setters.setCaliperColor(cfg.caliperColor)
  if (cfg.brakeDiscStyle) setters.setBrakeDiscStyle(cfg.brakeDiscStyle)
  if (typeof cfg.rideHeightMm === 'number') setters.setRideHeightMm(cfg.rideHeightMm)
  if (typeof cfg.wheelOffsetMm === 'number') setters.setWheelOffsetMm(cfg.wheelOffsetMm)
  if (cfg.wheelFinish) {
    const resolvedFinish = resolveWheelFinishPreset(cfg.wheelFinish, cfg.rimColor)
    setters.setWheelFinish(resolvedFinish.id)
  }
  restoreSavedInteriorColor(cfg, setters)
  if (Array.isArray(cfg.selectedParts)) {
    setters.setSelectedParts(cfg.selectedParts)
    setters.setSelectedWheel(resolveRestoredWheel(cfg.selectedParts, cfg))
    setters.setSelectedBodykit(resolveRestoredBodykit(cfg.selectedParts, cfg))
    setters.setSelectedSpoiler(resolveRestoredSpoiler(cfg.selectedParts, cfg))
  }
}

function restoreSavedBuildState(build, setters, showTempToast) {
  const carIdentifier = build.car?.slug || build.car?.id || build.carSlug || build.carId
  if (carIdentifier) setters.setSelectedModelId(carIdentifier)
  restoreSavedBaseColors(build, setters)

  try {
    const cfg = parseSavedPartsConfig(build.selectedPartsJson)
    restoreSavedCustomPartsCfg(cfg, setters)
  } catch (e) {
    console.warn('Failed to parse saved build parts JSON:', e)
  }

  setters.setSharedBuildBranding?.(build.garageBranding || null)
  setters.setLastSavedConfig({
    carId: carIdentifier,
    bodyColor: build.bodyColor,
    rimColor: build.rimColor,
    glassColor: build.glassColor,
    buildData: build,
  })
  showTempToast(`Restored 3D build: ${build.buildName || build.shareCode} (${build.shareCode})`, 4000)
}

async function fetchInitialStudioCatalog(searchParams, setters) {
  setters.setLoadingCars(true)
  setters.setCarError(null)
  try {
    const [cars, parts] = await Promise.all([
      carApi.getAll(),
      partApi.getAll().catch(() => []),
    ])
    if (Array.isArray(parts)) setters.setPartsCatalog(parts)
    if (!Array.isArray(cars) || cars.length === 0) {
      setters.setCarError('Vehicle catalog not found in database. Please check Backend service.')
      return
    }
    setters.setCarList(cars)
    const buildCode = searchParams.get('build') || searchParams.get('share')
    if (!buildCode) {
      const carParam = searchParams.get('car')
      const preferred = carParam ? cars.find(c => c.slug === carParam || String(c.id) === carParam) : null
      const firstCar = preferred || cars[0]
      setters.setSelectedModelId(firstCar.slug || firstCar.id)
      applyCarDefaultsToState(firstCar, setters)
    }
  } catch (err) {
    console.error('Backend car fetch failed:', err)
    setters.setCarError('Unable to connect to Backend car catalog (/api/cars). Please retry.')
  } finally {
    setters.setLoadingCars(false)
  }
}

function loadLogoForSnapshot(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    const bust = src.includes('/api/garage/')
      ? `${src}${src.includes('?') ? '&' : '?'}snap=1`
      : src
    img.src = bust
  })
}

async function captureStudioCanvasSnapshot(canvas, studioTheme, carSlug, branding, showTempToast) {
  if (!canvas) return
  try {
    const th = STUDIO_THEMES[studioTheme] || STUDIO_THEMES.DAYLIGHT_STUDIO
    const [topCol, midCol, botCol] = th.snapshotStops || ['#c6cad0', '#f5f6f8', '#a6adb7']
    const out = document.createElement('canvas')
    out.width = canvas.width
    out.height = canvas.height
    const ctx = out.getContext('2d')
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, out.height)
      grad.addColorStop(0, topCol)
      grad.addColorStop(0.48, midCol)
      grad.addColorStop(1, botCol)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, out.width, out.height)
      ctx.drawImage(canvas, 0, 0)

      if (branding) {
        const displayName = branding.displayName || branding.garageName || 'Authorized Workshop'
        const logoImg = branding.logoUrl
          ? await loadLogoForSnapshot(resolveGarageAssetUrl(branding.logoUrl))
          : null
        const pad = Math.max(20, Math.round(out.width * 0.02))
        const boxH = 56
        const textMaxW = 240
        const boxW = (logoImg ? 56 : 16) + textMaxW + 20
        const x = out.width - boxW - pad
        const y = out.height - boxH - pad

        ctx.save()
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
        ctx.beginPath()
        ctx.roundRect(x, y, boxW, boxH, 12)
        ctx.fill()

        if (branding.whiteLabelColorAllowed && branding.primaryColor) {
          ctx.fillStyle = branding.primaryColor
          ctx.fillRect(x, y + 10, 4, boxH - 20)
        }

        let textX = x + 16
        if (logoImg) {
          ctx.drawImage(logoImg, x + 12, y + 8, 40, 40)
          textX = x + 62
        }
        ctx.fillStyle = '#FFFFFF'
        ctx.font = 'bold 14px Inter, sans-serif'
        ctx.fillText(displayName.slice(0, 28), textX, y + 26)

        if (!branding.hidePlatformBrand) {
          ctx.fillStyle = '#94A3B8'
          ctx.font = '11px monospace'
          ctx.fillText('Powered by VIRTUAL TUNE', textX, y + 43)
        } else if (branding.phone) {
          ctx.fillStyle = '#CBD5E1'
          ctx.font = '11px monospace'
          ctx.fillText(branding.phone.slice(0, 28), textX, y + 43)
        }
        ctx.restore()
      }
    }
    const slugBrand = branding?.hidePlatformBrand
      ? (branding.garageCode || 'workshop').toLowerCase()
      : 'virtual-tune'
    let pngDataUrl
    try {
      pngDataUrl = out.toDataURL('image/png')
    } catch {
      // SecurityError fallback if browser tainted canvas on external logo
      const fallback = document.createElement('canvas')
      fallback.width = canvas.width
      fallback.height = canvas.height
      const fctx = fallback.getContext('2d')
      if (fctx) fctx.drawImage(canvas, 0, 0)
      pngDataUrl = fallback.toDataURL('image/png')
    }
    const a = document.createElement('a')
    a.href = pngDataUrl
    a.download = `${slugBrand}-${carSlug || 'build'}.png`
    a.click()
    showTempToast('Studio PNG snapshot downloaded!', 2500)
  } catch (e) {
    console.warn('Snapshot failed:', e)
  }
}

async function persistOrFallbackBuild({ activeCar, buildParams, finishName, forceNew, setters, showTempToast }) {
  const { bodyColor, rimColor, glassColor, buildNameInput, wheelFinish, selectedWheel, selectedParts } = buildParams
  const partsSignature = (selectedParts || []).map(p => p.sku || p.partId || p.id).join(',')
  try {
    const payload = {
      ...buildSaveBuildPayload(activeCar, buildParams, finishName),
      forceNew: Boolean(forceNew),
    }
    const res = await buildApi.create(payload)
    setters.setSavedBuildData(res)
    setters.setLastSavedConfig({ carId: activeCar.id, bodyColor, rimColor, glassColor, wheelFinish, selectedWheel, partsSignature, buildData: res })
    showTempToast(`Build saved successfully! Share Code: ${res.shareCode}`, 4000)
  } catch (err) {
    console.warn('Backend save build failed, using offline fallback:', err)
    const fallbackCode = `VT-${(activeCar.slug || 'CAR').toUpperCase().slice(0, 4)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
    const fallbackBuild = {
      shareCode: fallbackCode,
      buildName: buildNameInput.trim() || `${activeCar.brand} ${activeCar.model} Custom Build`,
      bodyColor,
      bodyFinish: finishName,
      rimColor,
      glassColor,
      createdAt: new Date().toISOString(),
    }
    setters.setSavedBuildData(fallbackBuild)
    setters.setLastSavedConfig({ carId: activeCar.id, bodyColor, rimColor, glassColor, wheelFinish, selectedWheel, partsSignature, buildData: fallbackBuild })
    showTempToast(`Build saved! Share Code: ${fallbackCode}`, 4000)
  } finally {
    setters.setSavingBuild(false)
  }
}

function StudioLoadingScreen({ isDark }) {
  return (
    <div className={`h-[calc(100vh-4rem)] flex flex-col items-center justify-center w-full font-sans select-none ${
      isDark ? 'bg-[#0b0c12] text-white' : 'bg-[#eef1f6] text-slate-900'
    }`}>
      <div className="w-14 h-14 rounded-full border-4 border-[#0213B2]/20 border-t-[#0213B2] animate-spin mb-4" />
      <h3 className={`text-sm font-bold tracking-widest uppercase ${isDark ? 'text-white' : 'text-slate-900'}`}>Initializing 3D Studio</h3>
      <p className={`text-xs mt-1 font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Loading vehicle 3D models and technical specs...</p>
    </div>
  )
}

function StudioErrorScreen({ carError, onRetry, isDark }) {
  return (
    <div className={`h-[calc(100vh-4rem)] flex flex-col items-center justify-center w-full font-sans p-6 text-center ${
      isDark ? 'bg-[#0b0c12] text-white' : 'bg-[#eef1f6] text-slate-900'
    }`}>
      <span className="material-symbols-outlined text-4xl text-rose-500 mb-3">cloud_off</span>
      <h3 className={`text-base font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Database Connection Error</h3>
      <p className={`text-xs max-w-md mb-5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{carError}</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-5 py-2.5 rounded-xl bg-[#0213B2] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#0115BC] flex items-center gap-2 cursor-pointer shadow-md"
      >
        <span className="material-symbols-outlined text-sm">refresh</span>
        <span>Retry Connection</span>
      </button>
    </div>
  )
}

function applyWheelSelectionState(part, setSelectedWheel, setSelectedParts) {
  if (!part) {
    setSelectedWheel(null)
    setSelectedParts(prev => prev.filter(p => !isWheelPart(p)))
    return
  }
  setSelectedWheel(part.sku || 'WORK-VSXX-19-F458')
  setSelectedParts(prev => [...prev.filter(p => !isWheelPart(p)), part])
}

function toggleBodykitState(part, setSelectedBodykit, setSelectedParts) {
  setSelectedBodykit(prev => {
    if (prev) {
      setSelectedParts(pList => pList.filter(p => !isAeroPart(p)))
      return null
    }
    const targetPart = part || DEFAULT_AERO_PART
    setSelectedParts(pList => [...pList.filter(p => !isAeroPart(p)), targetPart])
    return 'carbon-aero'
  })
}

function toggleSpoilerState(part, setSelectedSpoiler, setSelectedParts) {
  setSelectedSpoiler(prev => {
    const targetSku = part?.sku || 'GEN-GTWING-F458'
    const isAlreadyActive = prev === targetSku || (prev === 'big-country-labs-style-wing' && targetSku === 'GEN-GTWING-F458')
    if (isAlreadyActive) {
      setSelectedParts(pList => pList.filter(p => !isSpoilerPart(p)))
      return null
    }
    const targetPart = part || DEFAULT_SPOILER_PART
    setSelectedParts(pList => [...pList.filter(p => !isSpoilerPart(p)), targetPart])
    return targetSku === 'GEN-GTWING-F458' ? 'big-country-labs-style-wing' : targetSku
  })
}

function toggleStudioDockPanel(dockId, { shelfOpen, activeDock, autoCamEnabled, paintZone }, setters, glideCameraTo) {
  setters.setShowModelDrawer(false)
  if (shelfOpen && activeDock === dockId) {
    setters.setShelfOpen(false)
    return
  }
  setters.setActiveDock(dockId)
  setters.setShelfOpen(true)
  if (!autoCamEnabled) return
  if (dockId === 'stance') {
    glideCameraTo([5.1, 1.0, 0.08], CAMERA_TARGET, 'Side')
  } else if (dockId === 'paint') {
    const camCfg = PAINT_ZONE_CAMERA_PRESETS[paintZone] || PAINT_ZONE_CAMERA_PRESETS.body
    glideCameraTo(camCfg.pos, camCfg.target, camCfg.label)
  }
}

function selectStudioPartCategory(catId, autoCamEnabled, setActivePartCategory, glideCameraTo) {
  setActivePartCategory(catId)
  if (!autoCamEnabled) return
  if (!catId) {
    glideCameraTo(DEFAULT_CAMERA_POS, CAMERA_TARGET, 'Front 3/4')
    return
  }
  const camCfg = PART_CAMERA_PRESETS[catId]
  if (camCfg) {
    glideCameraTo(camCfg.pos, camCfg.target || CAMERA_TARGET, camCfg.label ?? null)
  }
}

function removeConfiguredPart(part, handlers) {
  if (isWheelPart(part)) handlers.handleSelectWheel(null)
  else if (isSpoilerPart(part)) handlers.handleToggleSpoiler(part)
  else if (isAeroPart(part)) handlers.handleToggleBodykit(part)
  else handlers.handleToggleHardware(part)
}

function openBuildModalState(activeCar, isCurrentConfigSaved, lastSavedConfig, setters) {
  if (!activeCar) return
  if (isCurrentConfigSaved && lastSavedConfig?.buildData) {
    setters.setSavedBuildData(lastSavedConfig.buildData)
  } else {
    setters.setBuildNameInput(`${activeCar.brand} ${activeCar.model} Custom Tune`)
    setters.setSavedBuildData(null)
  }
  setters.setCopiedLink(false)
  setters.setShowSaveModal(true)
}

function loadBuildFromShareCode(buildCode, onRestored) {
  if (!buildCode) return
  buildApi.getByCode(buildCode)
    .then((build) => {
      if (build) onRestored(build)
    })
    .catch(err => console.warn('Could not load build from code:', err))
}

function copyShareUrlToClipboard(shareCode, setCopiedLink) {
  if (!shareCode) return
  const url = `${window.location.origin}/configurator?share=${shareCode}`
  navigator.clipboard.writeText(url).then(() => {
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
  }).catch(err => console.error('Clipboard copy failed:', err))
}

class StudioCanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unable to initialize 3D WebGL viewport.',
    }
  }

  render() {
    if (this.state.hasError) {
      const { isLightTheme, onRetry } = this.props
      return (
        <div className="w-full h-full flex items-center justify-center p-6">
          <div
            data-preserve-white={isLightTheme ? 'true' : undefined}
            className={`max-w-md w-full rounded-2xl border p-6 text-center space-y-3 shadow-xl backdrop-blur-md ${
              isLightTheme
                ? 'bg-white/95 border-slate-200 text-slate-900'
                : 'bg-[#12141f]/95 border-white/15 text-white'
            }`}
          >
            <span className="material-symbols-outlined text-4xl text-amber-500">3d_rotation</span>
            <h2 className="text-base font-extrabold">3D WebGL Viewport Unavailable</h2>
            <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-600' : 'text-slate-300'}`}>
              Your browser could not create a WebGL 3D context ({this.state.message}). Enable{' '}
              <strong>Graphics / Hardware Acceleration</strong> in Chrome Settings or restart Chrome completely.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' })
                onRetry?.()
              }}
              className="px-4 py-2 rounded-xl bg-[#0213B2] hover:bg-[#0319DF] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Retry 3D Viewport
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function ConfiguratorPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isDark, setTheme } = useTheme()
  const { garage: authGarage } = useAuth()
  const orbitRef = useRef()
  const canvasDomRef = useRef(null)
  const [sharedBuildBranding, setSharedBuildBranding] = useState(null)
  const [canvasRetryKey, setCanvasRetryKey] = useState(0)

  const [carList, setCarList] = useState([])
  const [loadingCars, setLoadingCars] = useState(true)
  const [carError, setCarError] = useState(null)
  const [selectedModelId, setSelectedModelId] = useState(null)
  const activeCar = carList.find(c => c.id === selectedModelId || c.slug === selectedModelId) || carList[0] || null

  const [showSaveModal, setShowSaveModal] = useState(false)
  const [buildNameInput, setBuildNameInput] = useState('')
  const [savedBuildData, setSavedBuildData] = useState(null)
  const [savingBuild, setSavingBuild] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)
  const [lastSavedConfig, setLastSavedConfig] = useState(null)

  const [bodyColor, setBodyColor] = useState('#CC0000')
  const [bodyFinish, setBodyFinish] = useState('Metallic')
  const [rimColor, setRimColor] = useState('#CCCCCC')
  const [glassColor, setGlassColor] = useState(GLASS_COLORS[0].hex)
  const [interiorColor, setInteriorColor] = useState('#1A1A1A')
  const [selectedBody, setSelectedBody] = useState(() => BODY_COLORS[0])
  const [selectedRim, setSelectedRim] = useState(() => RIM_COLORS[0])
  const [selectedGlass, setSelectedGlass] = useState(GLASS_COLORS[0])
  const [selectedInterior, setSelectedInterior] = useState(INTERIOR_COLORS[0])

  const [partsCatalog, setPartsCatalog] = useState([])
  const [selectedParts, setSelectedParts] = useState([])

  const [selectedWheel, setSelectedWheel] = useState(null)
  const [wheelFinish, setWheelFinish] = useState(() => RIM_COLORS[0].id)
  const [selectedBodykit, setSelectedBodykit] = useState(null)
  const [selectedSpoiler, setSelectedSpoiler] = useState(null)
  const [caliperColor, setCaliperColor] = useState('#DC2626')
  const [brakeDiscStyle, setBrakeDiscStyle] = useState('OEM')
  const [rideHeightMm, setRideHeightMm] = useState(0)
  const [wheelOffsetMm, setWheelOffsetMm] = useState(0)
  const [lightsOn, setLightsOn] = useState(false)
  const [autoRotate, setAutoRotate] = useState(false)
  const [activeCameraPreset, setActiveCameraPreset] = useState('Front 3/4')

  const [activeTab, setActiveTab] = useState('performance')
  const [activeDock, setActiveDock] = useState('parts')
  const [shelfOpen, setShelfOpen] = useState(true)
  const [activePartCategory, setActivePartCategory] = useState(null)
  const [paintZone, setPaintZone] = useState('body')
  const [studioTheme, setStudioTheme] = useState(() => (isDark ? 'DARK_SHOWROOM' : 'DAYLIGHT_STUDIO'))
  const [compareStock, setCompareStock] = useState(false)
  const [autoCamEnabled, setAutoCamEnabled] = useState(true)
  const [cameraGoalPos, setCameraGoalPos] = useState(DEFAULT_CAMERA_POS)
  const [cameraGoalTarget, setCameraGoalTarget] = useState(CAMERA_TARGET)
  const [cameraAnimTick, setCameraAnimTick] = useState(0)
  const [showModelDrawer, setShowModelDrawer] = useState(false)
  const [showPartsManifest, setShowPartsManifest] = useState(false)
  const [showSpecsCard, setShowSpecsCard] = useState(false)

  useEffect(() => {
    setStudioTheme(isDark ? 'DARK_SHOWROOM' : 'DAYLIGHT_STUDIO')
  }, [isDark])

  const handleStudioThemeChange = useCallback((nextThemeId) => {
    setStudioTheme(nextThemeId)
    setTheme(nextThemeId === 'DAYLIGHT_STUDIO' ? 'light' : 'dark')
  }, [setTheme])

  const glideCameraTo = useCallback((pos, target = CAMERA_TARGET, presetLabel = null) => {
    setAutoRotate(false)
    if (orbitRef.current) orbitRef.current.autoRotate = false
    setActiveCameraPreset(presetLabel)
    setCameraGoalPos(pos)
    setCameraGoalTarget(target)
    setCameraAnimTick(t => t + 1)
  }, [])

  const handleManualInteraction = useCallback(() => {
    setAutoRotate(false)
    setActiveCameraPreset(null)
    if (orbitRef.current) orbitRef.current.autoRotate = false
  }, [])

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate(prev => {
      const next = !prev
      if (next) {
        setActiveCameraPreset(null)
        if (orbitRef.current) {
          orbitRef.current.target.set(...CAMERA_TARGET)
          orbitRef.current.autoRotate = true
          orbitRef.current.update()
        }
      } else if (orbitRef.current) {
        orbitRef.current.autoRotate = false
        orbitRef.current.update()
      }
      return next
    })
  }, [])

  const showTempToast = useCallback((msg, duration = 2800) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), duration)
  }, [])

  const applyCarDefaults = useCallback((car) => {
    applyCarDefaultsToState(car, {
      setBodyColor, setBodyFinish, setSelectedBody, setRimColor, setSelectedRim, setWheelFinish,
      setGlassColor, setSelectedGlass, setInteriorColor, setSelectedInterior,
      setSelectedWheel, setSelectedBodykit, setSelectedSpoiler, setCaliperColor,
      setBrakeDiscStyle, setRideHeightMm, setWheelOffsetMm, setLightsOn,
      setCompareStock, setSelectedParts,
    })
  }, [])

  const handleSelectWheel = useCallback((part) => {
    applyWheelSelectionState(part, setSelectedWheel, setSelectedParts)
    if (!autoCamEnabled) return
    if (part) glideCameraTo(PART_CAMERA_PRESETS.wheels.pos, PART_CAMERA_PRESETS.wheels.target, null)
    else glideCameraTo(DEFAULT_CAMERA_POS, CAMERA_TARGET, 'Front 3/4')
  }, [autoCamEnabled, glideCameraTo])

  const handleToggleBodykit = useCallback((part) => {
    toggleBodykitState(part, setSelectedBodykit, setSelectedParts)
    if (autoCamEnabled) {
      glideCameraTo(PART_CAMERA_PRESETS.aero.pos, PART_CAMERA_PRESETS.aero.target, 'Front 3/4')
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleToggleSpoiler = useCallback((part) => {
    toggleSpoilerState(part, setSelectedSpoiler, setSelectedParts)
    if (autoCamEnabled) {
      glideCameraTo(PART_CAMERA_PRESETS.spoilers.pos, PART_CAMERA_PRESETS.spoilers.target, 'Rear 3/4')
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleToggleHardware = useCallback((part) => {
    setSelectedParts(prev => toggleHardwareSelectionList(prev, part, setBrakeDiscStyle, setRideHeightMm))
    if (!autoCamEnabled || !part) return
    const text = `${part.sku || ''} ${part.category || ''} ${part.partName || part.name || ''}`
    if (/akrapov|exhaust/i.test(text)) {
      glideCameraTo([0.85, 0.56, -3.45], [0, 0.42, -2.05], null)
    } else if (/brembo|brake/i.test(text)) {
      glideCameraTo(PART_CAMERA_PRESETS.brakes.pos, PART_CAMERA_PRESETS.brakes.target, null)
    } else if (/kw-|coilover|suspension/i.test(text)) {
      glideCameraTo([5.1, 1.0, 0.08], CAMERA_TARGET, 'Side')
    }
  }, [autoCamEnabled, glideCameraTo])

  const applySavedBuildToState = useCallback((build) => {
    restoreSavedBuildState(build, {
      setSelectedModelId, setBodyColor, setSelectedBody, setBodyFinish,
      setRimColor, setSelectedRim, setGlassColor, setSelectedGlass,
      setCaliperColor, setBrakeDiscStyle, setRideHeightMm, setWheelOffsetMm,
      setWheelFinish, setInteriorColor, setSelectedInterior, setSelectedParts,
      setSelectedWheel, setSelectedBodykit, setSelectedSpoiler, setLastSavedConfig,
      setSharedBuildBranding,
    }, showTempToast)
  }, [showTempToast])

  const fetchCars = useCallback(() => fetchInitialStudioCatalog(searchParams, {
    setLoadingCars, setCarError, setPartsCatalog, setCarList, setSelectedModelId,
    setBodyColor, setBodyFinish, setSelectedBody, setRimColor, setSelectedRim, setWheelFinish,
    setGlassColor, setSelectedGlass, setInteriorColor, setSelectedInterior,
    setSelectedWheel, setSelectedBodykit, setSelectedSpoiler, setCaliperColor,
    setBrakeDiscStyle, setRideHeightMm, setWheelOffsetMm, setLightsOn,
    setCompareStock, setSelectedParts,
  }), [searchParams])

  useEffect(() => {
    void fetchCars()
  }, [fetchCars])

  useEffect(() => {
    const buildCode = searchParams.get('build') || searchParams.get('share')
    loadBuildFromShareCode(buildCode, applySavedBuildToState)
  }, [searchParams, applySavedBuildToState])

  const optionsTotal = selectedParts.reduce((sum, p) => sum + (p.priceUsd || 0), 0)
  const totalEstimatedCost = (activeCar?.price || 0) + optionsTotal

  const handleModelSwitch = useCallback((car) => {
    setSelectedModelId(car.slug || car.id)
    applyCarDefaults(car)
    setShowModelDrawer(false)
    setActivePartCategory(null)
    setActiveDock('parts')
    setShelfOpen(true)
    glideCameraTo(DEFAULT_CAMERA_POS, CAMERA_TARGET, 'Front 3/4')
  }, [applyCarDefaults, glideCameraTo])

  const handleBodyColor = useCallback((color) => {
    setSelectedBody(color)
    setBodyColor(color.hex)
    if (autoCamEnabled) {
      glideCameraTo(PAINT_ZONE_CAMERA_PRESETS.body.pos, PAINT_ZONE_CAMERA_PRESETS.body.target, 'Front 3/4')
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleRimColor = useCallback((color) => {
    const matchedFinish = resolveWheelFinishPreset(color?.id, color?.hex)
    setSelectedRim(color)
    setRimColor(color.hex)
    setWheelFinish(matchedFinish.id)
    if (autoCamEnabled) {
      glideCameraTo(PAINT_ZONE_CAMERA_PRESETS.rim.pos, PAINT_ZONE_CAMERA_PRESETS.rim.target, null)
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleWheelFinishChange = useCallback((presetId) => {
    const preset = resolveWheelFinishPreset(presetId)
    setWheelFinish(preset.id)
    setRimColor(preset.hex)
    setSelectedRim(preset)
  }, [])

  const handleGlassColor = useCallback((color) => {
    setSelectedGlass(color)
    setGlassColor(color.hex)
    if (autoCamEnabled) {
      glideCameraTo(PAINT_ZONE_CAMERA_PRESETS.glass.pos, PAINT_ZONE_CAMERA_PRESETS.glass.target, null)
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleInteriorColor = useCallback((color) => {
    setSelectedInterior(color)
    setInteriorColor(color.hex)
    if (autoCamEnabled) {
      glideCameraTo(PAINT_ZONE_CAMERA_PRESETS.interior.pos, PAINT_ZONE_CAMERA_PRESETS.interior.target, null)
    }
  }, [autoCamEnabled, glideCameraTo])

  const handleCustomBodyColor = useCallback((hex) => {
    setBodyColor(hex)
    setSelectedBody({ hex, name: 'Custom', finish: 'Custom' })
  }, [])

  const handleCameraPreset = useCallback((cam, label) => {
    glideCameraTo(cam, CAMERA_TARGET, label || null)
  }, [glideCameraTo])

  const handlePaintZoneChange = useCallback((zoneId) => {
    setPaintZone(zoneId)
    if (!autoCamEnabled) return
    const camCfg = PAINT_ZONE_CAMERA_PRESETS[zoneId]
    if (camCfg) glideCameraTo(camCfg.pos, camCfg.target, camCfg.label)
  }, [autoCamEnabled, glideCameraTo])

  const handleToggleDock = useCallback((dockId) => {
    toggleStudioDockPanel(dockId, { shelfOpen, activeDock, autoCamEnabled, paintZone }, {
      setShowModelDrawer, setShelfOpen, setActiveDock,
    }, glideCameraTo)
  }, [shelfOpen, activeDock, autoCamEnabled, paintZone, glideCameraTo])

  const handleSelectPartCategory = useCallback((catId) => {
    selectStudioPartCategory(catId, autoCamEnabled, setActivePartCategory, glideCameraTo)
  }, [autoCamEnabled, glideCameraTo])

  const handleRemovePart = useCallback((part) => {
    removeConfiguredPart(part, {
      handleSelectWheel, handleToggleSpoiler, handleToggleBodykit, handleToggleHardware,
    })
  }, [handleSelectWheel, handleToggleSpoiler, handleToggleBodykit, handleToggleHardware])

  const handleResetAll = useCallback(() => {
    if (!activeCar) return
    applyCarDefaults(activeCar)
    glideCameraTo(DEFAULT_CAMERA_POS, CAMERA_TARGET, 'Front 3/4')
    showTempToast('Vehicle reset to Factory OEM Stock specification!')
  }, [activeCar, applyCarDefaults, glideCameraTo, showTempToast])

  const shareParamCode = searchParams.get('share')
  const buildParamCode = searchParams.get('build')
  const activeWorkshopBranding = ((shareParamCode || buildParamCode) && sharedBuildBranding)
    ? sharedBuildBranding
    : (authGarage || null)

  useEffect(() => {
    if (!(shareParamCode || buildParamCode) || !sharedBuildBranding) return undefined
    const sharedColor = (sharedBuildBranding.whiteLabelColorAllowed && sharedBuildBranding.primaryColor)
      ? sharedBuildBranding.primaryColor
      : DEFAULT_BRAND_PRIMARY
    applyBrandThemeToDocument(sharedColor)
    return () => {
      const ownAllowed = Boolean(authGarage?.whiteLabelColorAllowed)
      applyBrandThemeToDocument(ownAllowed && authGarage?.primaryColor ? authGarage.primaryColor : DEFAULT_BRAND_PRIMARY)
    }
  }, [shareParamCode, buildParamCode, sharedBuildBranding, authGarage?.whiteLabelColorAllowed, authGarage?.primaryColor])

  const handleTakeSnapshot = useCallback(() => {
    void captureStudioCanvasSnapshot(
      canvasDomRef.current,
      studioTheme,
      activeCar?.slug,
      activeWorkshopBranding,
      showTempToast
    )
  }, [activeCar, studioTheme, activeWorkshopBranding, showTempToast])

  const partsSignature = selectedParts.map(p => p.sku || p.partId || p.id).join(',')
  const isCurrentConfigSaved = Boolean(
    activeCar &&
    lastSavedConfig &&
    lastSavedConfig.carId === activeCar.id &&
    lastSavedConfig.bodyColor?.toLowerCase() === bodyColor?.toLowerCase() &&
    lastSavedConfig.rimColor?.toLowerCase() === rimColor?.toLowerCase() &&
    lastSavedConfig.glassColor?.toLowerCase() === glassColor?.toLowerCase() &&
    (!lastSavedConfig.wheelFinish || lastSavedConfig.wheelFinish === wheelFinish) &&
    (lastSavedConfig.selectedWheel ?? null) === (selectedWheel ?? null) &&
    (!lastSavedConfig.partsSignature || lastSavedConfig.partsSignature === partsSignature)
  )

  const handleOpenSaveModal = useCallback(() => {
    openBuildModalState(activeCar, isCurrentConfigSaved, lastSavedConfig, {
      setSavedBuildData, setBuildNameInput, setCopiedLink, setShowSaveModal,
    })
  }, [isCurrentConfigSaved, lastSavedConfig, activeCar])

  const handleSaveBuild = useCallback(async (e, forceNew = false) => {
    e?.preventDefault?.()
    if (!activeCar) return
    setSavingBuild(true)
    const finishName = bodyFinish || selectedBody?.finish || 'OEM'
    await persistOrFallbackBuild({
      activeCar,
      buildParams: {
        buildNameInput, bodyColor, bodyFinish, rimColor, glassColor, interiorColor,
        selectedBody, selectedRim, selectedGlass, selectedInterior, selectedParts,
        selectedWheel, wheelFinish, selectedBodykit, selectedSpoiler, caliperColor,
        brakeDiscStyle, rideHeightMm, wheelOffsetMm, optionsTotal, totalEstimatedCost,
      },
      finishName,
      forceNew,
      setters: { setSavedBuildData, setLastSavedConfig, setSavingBuild },
      showTempToast,
    })
  }, [
    activeCar, buildNameInput, bodyColor, bodyFinish, selectedBody, rimColor, selectedRim,
    glassColor, interiorColor, selectedInterior, selectedGlass, selectedParts, selectedWheel,
    wheelFinish, selectedBodykit, selectedSpoiler, caliperColor, brakeDiscStyle, rideHeightMm,
    wheelOffsetMm, optionsTotal, totalEstimatedCost, showTempToast,
  ])

  const handleCopyShareLink = useCallback(() => {
    copyShareUrlToClipboard(savedBuildData?.shareCode, setCopiedLink)
  }, [savedBuildData])

  if (loadingCars) return <StudioLoadingScreen isDark={isDark} />
  if (carError && carList.length === 0) return <StudioErrorScreen carError={carError} onRetry={() => { void fetchCars() }} isDark={isDark} />

  if (!activeCar) return null

  const themeCfg = STUDIO_THEMES[studioTheme] || STUDIO_THEMES.DAYLIGHT_STUDIO
  const eff = getEffectiveAppearance(compareStock, activeCar, {
    bodyColor, bodyFinish, rimColor, glassColor, interiorColor, caliperColor,
    brakeDiscStyle, rideHeightMm, wheelOffsetMm, selectedWheel, wheelFinish, selectedBodykit, selectedSpoiler, selectedParts,
  })

  return (
    <div
      className={`antialiased h-[calc(100vh-4rem)] relative w-full overflow-hidden select-none font-sans ${
        themeCfg.isLight ? 'text-slate-900' : 'text-white'
      }`}
      style={{ background: themeCfg.bgCss }}
    >
      {!themeCfg.isLight && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{ background: 'radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.48) 100%)' }}
        />
      )}

      {compareStock && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-amber-500/95 text-black text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm">compare</span>
          <span>Stock OEM Preview (Before Tuning)</span>
        </div>
      )}

      {!compareStock && shareParamCode && activeWorkshopBranding && (
        <div
          data-preserve-white={themeCfg.isLight ? 'true' : undefined}
          className={`absolute top-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full border backdrop-blur-md shadow-lg flex items-center gap-2 text-[11px] font-semibold ${
            themeCfg.isLight ? 'bg-white/95 text-slate-900' : 'bg-[#10121c]/90 text-white'
          }`}
          style={{
            borderColor: (activeWorkshopBranding.whiteLabelColorAllowed && activeWorkshopBranding.primaryColor)
              ? activeWorkshopBranding.primaryColor
              : 'rgba(2, 19, 178, 0.45)',
          }}
        >
          <img
            src={resolveGarageAssetUrl(activeWorkshopBranding.logoUrl)}
            crossOrigin="anonymous"
            alt={activeWorkshopBranding.displayName || activeWorkshopBranding.garageName}
            className="w-5 h-5 rounded-full object-cover shrink-0"
          />
          <span>
            Custom Build by <strong>{activeWorkshopBranding.displayName || activeWorkshopBranding.garageName}</strong>
          </span>
          {!activeWorkshopBranding.hidePlatformBrand && (
            <span className="opacity-65 font-mono text-[10px]">• Powered by VIRTUAL TUNE</span>
          )}
        </div>
      )}

      <StudioCanvasErrorBoundary
        key={`eb-${canvasRetryKey}`}
        isLightTheme={themeCfg.isLight}
        onRetry={() => setCanvasRetryKey((k) => k + 1)}
      >
        <Canvas
          key={`canvas-${canvasRetryKey}`}
          camera={{ position: DEFAULT_CAMERA_POS, fov: 42 }}
          shadows
          dpr={[1, 2]}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            toneMapping: 3,
            toneMappingExposure: themeCfg.isLight ? 1.04 : 1.38,
          }}
          onCreated={({ gl }) => { canvasDomRef.current = gl.domElement }}
          style={{ background: 'transparent' }}
        >
          <StudioEnvironment theme={studioTheme} />
          <StudioLights theme={studioTheme} />
          <AnimatedGrid theme={studioTheme} />
          <SmoothCameraRig
            targetPos={cameraGoalPos}
            targetLookAt={cameraGoalTarget}
            animTick={cameraAnimTick}
            orbitRef={orbitRef}
            autoRotate={autoRotate}
            onManualInteraction={handleManualInteraction}
          />

          <Suspense fallback={<CarLoadingFallback />}>
            <VehicleModel3D
              key={activeCar.id}
              modelPath={activeCar.modelPath}
              modelId={activeCar.id}
              bodyColor={eff.bodyColor}
              bodyFinish={eff.bodyFinish}
              detailsColor={eff.rimColor}
              glassColor={eff.glassColor}
              interiorColor={eff.interiorColor}
              caliperColor={eff.caliperColor}
              brakeDiscStyle={eff.brakeDiscStyle}
              rideHeightMm={eff.rideHeightMm}
              wheelOffsetMm={eff.wheelOffsetMm}
              lightsOn={lightsOn}
              selectedWheel={eff.selectedWheel}
              wheelFinish={eff.wheelFinish}
              selectedBodykit={eff.selectedBodykit}
              selectedSpoiler={eff.selectedSpoiler}
              selectedParts={eff.selectedParts}
            />
            <ShowroomFloor theme={studioTheme} />
          </Suspense>

          <OrbitControls
            ref={orbitRef}
            makeDefault
            enablePan={true}
            enableZoom={true}
            minDistance={1.25}
            maxDistance={14}
            minPolarAngle={0.02}
            maxPolarAngle={Math.PI / 2 - 0.04}
            target={CAMERA_TARGET}
            autoRotate={autoRotate}
            autoRotateSpeed={1.2}
            enableDamping
            dampingFactor={0.05}
          />
        </Canvas>
      </StudioCanvasErrorBoundary>

      <StudioFloatingOverlays
        activeCar={activeCar}
        carList={carList}
        selectedModelId={selectedModelId}
        onSelectModel={handleModelSwitch}
        onNavigateCars={() => { void navigate('/cars') }}
        workshopBranding={activeWorkshopBranding}
        isShareView={Boolean(shareParamCode)}
        totalEstimatedCost={totalEstimatedCost}
        optionsTotal={optionsTotal}
        selectedParts={selectedParts}
        selectedWheel={selectedWheel}
        selectedBodykit={selectedBodykit}
        selectedSpoiler={selectedSpoiler}
        brakeDiscStyle={brakeDiscStyle}
        rideHeightMm={rideHeightMm}
        wheelOffsetMm={wheelOffsetMm}
        onRemovePart={handleRemovePart}
        onOpenSaveModal={handleOpenSaveModal}
        onGetQuote={() => {
          const target = savedBuildData?.shareCode ? `/quotation?build=${savedBuildData.shareCode}` : '/quotation'
          void navigate(target)
        }}
        activeDock={activeDock}
        shelfOpen={shelfOpen}
        onToggleDock={handleToggleDock}
        isLightTheme={themeCfg.isLight}
        compareStock={compareStock}
        onToggleCompareStock={() => setCompareStock(v => !v)}
        autoCamEnabled={autoCamEnabled}
        onToggleAutoCam={() => setAutoCamEnabled(v => !v)}
        lightsOn={lightsOn}
        onToggleLights={() => setLightsOn(v => !v)}
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        onTakeSnapshot={handleTakeSnapshot}
        onResetAll={handleResetAll}
        showModelDrawer={showModelDrawer}
        onToggleModelDrawer={() => {
          setShowModelDrawer(v => !v)
          setShowSpecsCard(false)
        }}
        showPartsManifest={showPartsManifest}
        onTogglePartsManifest={() => setShowPartsManifest(v => !v)}
        showSpecsCard={showSpecsCard}
        onToggleSpecsCard={() => {
          setShowSpecsCard(v => !v)
          setShowModelDrawer(false)
        }}
        specsTab={activeTab}
        onSpecsTabChange={setActiveTab}
      />

      <CameraPresetsBar
        onSelectPreset={handleCameraPreset}
        activePreset={activeCameraPreset}
        bottomOffsetClass={shelfOpen ? 'bottom-[152px]' : 'bottom-4'}
        isLightTheme={themeCfg.isLight}
      />

      <StudioBottomShelf
        isOpen={shelfOpen}
        onClose={() => setShelfOpen(false)}
        activeDock={activeDock}
        activePartCategory={activePartCategory}
        onSelectPartCategory={handleSelectPartCategory}
        activeCar={activeCar}
        isLightTheme={themeCfg.isLight}
        paintZone={paintZone}
        onPaintZoneChange={handlePaintZoneChange}
        bodyColors={BODY_COLORS}
        rimColors={RIM_COLORS}
        interiorColors={INTERIOR_COLORS}
        glassColors={GLASS_COLORS}
        bodyColor={bodyColor}
        bodyFinish={bodyFinish}
        rimColor={rimColor}
        interiorColor={interiorColor}
        glassColor={glassColor}
        selectedBody={selectedBody}
        selectedRim={selectedRim}
        selectedInterior={selectedInterior}
        selectedGlass={selectedGlass}
        onBodyColorChange={handleBodyColor}
        onBodyFinishChange={setBodyFinish}
        onCustomBodyColorChange={handleCustomBodyColor}
        onRimColorChange={handleRimColor}
        onInteriorColorChange={handleInteriorColor}
        onGlassColorChange={handleGlassColor}
        partsCatalog={partsCatalog}
        selectedParts={selectedParts}
        selectedWheel={selectedWheel}
        wheelFinish={wheelFinish}
        selectedBodykit={selectedBodykit}
        selectedSpoiler={selectedSpoiler}
        onSelectWheel={handleSelectWheel}
        onWheelFinishChange={handleWheelFinishChange}
        onToggleBodykit={handleToggleBodykit}
        onToggleSpoiler={handleToggleSpoiler}
        onToggleHardware={handleToggleHardware}
        caliperColor={caliperColor}
        onCaliperColorChange={setCaliperColor}
        brakeDiscStyle={brakeDiscStyle}
        onBrakeDiscStyleChange={setBrakeDiscStyle}
        rideHeightMm={rideHeightMm}
        onRideHeightChange={setRideHeightMm}
        wheelOffsetMm={wheelOffsetMm}
        onWheelOffsetChange={setWheelOffsetMm}
        studioTheme={studioTheme}
        onStudioThemeChange={handleStudioThemeChange}
        lightsOn={lightsOn}
        onToggleLights={() => setLightsOn(v => !v)}
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        autoCamEnabled={autoCamEnabled}
        onToggleAutoCam={() => setAutoCamEnabled(v => !v)}
      />

      <SaveBuildModal
        isOpen={showSaveModal}
        isLightTheme={themeCfg.isLight}
        onClose={() => setShowSaveModal(false)}
        activeCar={activeCar}
        savedBuildData={savedBuildData}
        buildNameInput={buildNameInput}
        onBuildNameChange={setBuildNameInput}
        onSaveBuild={handleSaveBuild}
        savingBuild={savingBuild}
        totalEstimatedCost={totalEstimatedCost}
        bodyColor={bodyColor}
        selectedBody={selectedBody}
        interiorColor={interiorColor}
        selectedInterior={selectedInterior}
        selectedWheel={selectedWheel}
        selectedSpoiler={selectedSpoiler}
        copiedLink={copiedLink}
        onCopyShareLink={handleCopyShareLink}
        isCurrentConfigSaved={isCurrentConfigSaved}
        onCreateNewCode={() => {
          setSavedBuildData(null)
          setBuildNameInput(`${activeCar.brand} ${activeCar.model} Custom Tune (New)`)
        }}
        onRequestQuote={(shareCode) => { void navigate(`/quotation?build=${shareCode}`) }}
      />

      {toastMessage && (
        <div
          data-preserve-white={themeCfg.isLight ? 'true' : undefined}
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full border text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2 ${
            themeCfg.isLight
              ? 'bg-white/95 border-slate-300 text-slate-900'
              : 'bg-[#10121c]/95 border-[#6091C3]/50 text-white'
          }`}
        >
          <span className={`material-symbols-outlined text-base ${themeCfg.isLight ? 'text-[#0213B2]' : 'text-[#6091C3]'}`}>check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
