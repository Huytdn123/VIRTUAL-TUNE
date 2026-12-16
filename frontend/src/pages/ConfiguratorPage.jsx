import React, { useState, useEffect, useCallback, Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
import { carApi, buildApi, partApi } from '../services/api'
import CameraPresetsBar from '../components/configurator/CameraPresetsBar'
import SaveBuildModal from '../components/configurator/SaveBuildModal'
import StudioBottomShelf from '../components/configurator/StudioBottomShelf'
import StudioFloatingOverlays from '../components/configurator/StudioFloatingOverlays'

const BODY_COLORS = [
  { hex: '#CC0000', name: 'Rosso Corsa', finish: 'Metallic' },
  { hex: '#1A1A1A', name: 'Nero Daytona', finish: 'Solid' },
  { hex: '#F5C400', name: 'Giallo Modena', finish: 'Metallic' },
  { hex: '#FAFAFA', name: 'Bianco Italia', finish: 'Pearl' },
  { hex: '#B87A2A', name: 'Bronzo Fiorano', finish: 'Metallic' },
  { hex: '#FF6B00', name: 'McLaren Papaya Orange', finish: 'Metallic' },
  { hex: '#1B4D8E', name: 'Le Mans Blue', finish: 'Metallic' },
  { hex: '#2D5A27', name: 'British Racing Green', finish: 'Satin' },
  { hex: '#7A7A7A', name: 'Grigio Silverstone', finish: 'Metallic' },
  { hex: '#0A1A6E', name: 'Blu Tour de France', finish: 'Metallic' },
]

const RIM_COLORS = [
  { hex: '#CCCCCC', name: 'Argento (Silver)' },
  { hex: '#1A1A1A', name: 'Nero Lucido (Gloss Black)' },
  { hex: '#B87A2A', name: 'Oro Spazzolato (Brushed Gold)' },
  { hex: '#4A4A4A', name: 'Grigio Antracite (Anthracite)' },
  { hex: '#2D2D2D', name: 'Gunmetal Dark' },
  { hex: '#8C6A3A', name: 'Bronze Satin' },
  { hex: '#5C5C5C', name: 'Titanium Matte' },
]

const GLASS_COLORS = [
  { hex: '#161c24', name: 'OEM Clear (Light Tint)' },
  { hex: '#0a0d12', name: 'Nero Privacy Tint' },
  { hex: '#142218', name: 'European Green Acoustic' },
  { hex: '#1c2432', name: 'Smoked Blue Polarized' },
]

export const INTERIOR_COLORS = [
  { hex: '#1A1A1A', name: 'Nero', finish: 'Full Grain Leather' },
  { hex: '#8B0000', name: 'Rosso', finish: 'Semi-Aniline Leather' },
  { hex: '#8B5A2B', name: 'Cuoio', finish: 'Poltrona Frau Leather' },
  { hex: '#E6DAC8', name: 'Crema', finish: 'Alcantara & Nappa' },
]

const CAMERA_TARGET = [0, 0.45, 0]

const PART_CAMERA_PRESETS = {
  wheels: { label: 'Side', pos: [5.2, 0.95, 2.3] },
  brakes: { label: 'Side', pos: [4.0, 0.72, 1.75] },
  spoilers: { label: 'Rear 3/4', pos: [-4.6, 1.75, -5.2] },
  aero: { label: 'Front 3/4', pos: [4.6, 1.45, 5.3] },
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
      caliperColor: '#1f2937',
      brakeDiscStyle: 'OEM',
      rideHeightMm: 0,
      wheelOffsetMm: 0,
      selectedWheel: null,
      selectedBodykit: null,
      selectedSpoiler: null,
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
  const matchedRim = RIM_COLORS.find(c => c.hex.toLowerCase() === defRim.toLowerCase()) || { hex: defRim, name: 'OEM Rim' }
  setters.setBodyColor(defBody)
  setters.setBodyFinish(matchedBody.finish || 'Metallic')
  setters.setSelectedBody(matchedBody)
  setters.setRimColor(defRim)
  setters.setSelectedRim(matchedRim)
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
    setters.setRimColor(build.rimColor)
    const restoredRim = RIM_COLORS.find(c => c.hex.toLowerCase() === build.rimColor.toLowerCase()) || { hex: build.rimColor, name: 'Custom Rim' }
    setters.setSelectedRim(restoredRim)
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
  if (cfg.wheelFinish) setters.setWheelFinish(cfg.wheelFinish)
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

function captureStudioCanvasSnapshot(canvas, studioTheme, carSlug, showTempToast) {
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
    }
    const a = document.createElement('a')
    a.href = out.toDataURL('image/png')
    a.download = `virtual-tune-${carSlug || 'build'}.png`
    a.click()
    showTempToast('Studio PNG snapshot downloaded!', 2500)
  } catch (e) {
    console.warn('Snapshot failed:', e)
  }
}

async function persistOrFallbackBuild({ activeCar, buildParams, finishName, forceNew, setters, showTempToast }) {
  const { bodyColor, rimColor, glassColor, buildNameInput } = buildParams
  try {
    const payload = {
      ...buildSaveBuildPayload(activeCar, buildParams, finishName),
      forceNew: Boolean(forceNew),
    }
    const res = await buildApi.create(payload)
    setters.setSavedBuildData(res)
    setters.setLastSavedConfig({ carId: activeCar.id, bodyColor, rimColor, glassColor, buildData: res })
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
    setters.setLastSavedConfig({ carId: activeCar.id, bodyColor, rimColor, glassColor, buildData: fallbackBuild })
    showTempToast(`Build saved! Share Code: ${fallbackCode}`, 4000)
  } finally {
    setters.setSavingBuild(false)
  }
}

function StudioLoadingScreen() {
  return (
    <div className="bg-[#0d0d12] text-white h-[calc(100vh-4rem)] flex flex-col items-center justify-center w-full font-sans select-none">
      <div className="w-14 h-14 rounded-full border-4 border-primary/20 border-t-primary animate-spin mb-4" />
      <h3 className="text-sm font-bold tracking-widest uppercase text-white/90">Initializing 3D Studio</h3>
      <p className="text-xs text-white/40 mt-1 font-mono">Loading vehicle 3D models and technical specs...</p>
    </div>
  )
}

function StudioErrorScreen({ carError, onRetry }) {
  return (
    <div className="bg-[#0d0d12] text-white h-[calc(100vh-4rem)] flex flex-col items-center justify-center w-full font-sans p-6 text-center">
      <span className="material-symbols-outlined text-4xl text-rose-500 mb-3">cloud_off</span>
      <h3 className="text-base font-bold text-white mb-1">Database Connection Error</h3>
      <p className="text-xs text-white/60 max-w-md mb-5">{carError}</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold uppercase tracking-wider hover:bg-primary/90 flex items-center gap-2 cursor-pointer"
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

function toggleStudioDockPanel(dockId, { shelfOpen, activeDock, autoCamEnabled }, setters) {
  setters.setShowModelDrawer(false)
  if (shelfOpen && activeDock === dockId) {
    setters.setShelfOpen(false)
    return
  }
  setters.setActiveDock(dockId)
  setters.setShelfOpen(true)
  if (dockId === 'stance' && autoCamEnabled) {
    setters.setActiveCameraPreset('Side')
    setters.setCameraGoalPos([6.2, 1.05, 0.15])
    setters.setCameraAnimTick(t => t + 1)
  }
}

function selectStudioPartCategory(catId, autoCamEnabled, setters) {
  setters.setActivePartCategory(catId)
  const camCfg = catId ? PART_CAMERA_PRESETS[catId] : null
  if (!autoCamEnabled || !camCfg) return
  setters.setActiveCameraPreset(camCfg.label)
  setters.setCameraGoalPos(camCfg.pos)
  setters.setCameraAnimTick(t => t + 1)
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

export default function ConfiguratorPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isDark } = useTheme()
  const orbitRef = useRef()
  const canvasDomRef = useRef(null)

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
  const [wheelFinish, setWheelFinish] = useState('GLOSS_BLACK')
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
  const [studioTheme, setStudioTheme] = useState('DAYLIGHT_STUDIO')
  const [compareStock, setCompareStock] = useState(false)
  const [autoCamEnabled, setAutoCamEnabled] = useState(true)
  const [cameraGoalPos, setCameraGoalPos] = useState([4.6, 1.9, 5.5])
  const [cameraAnimTick, setCameraAnimTick] = useState(0)
  const [showModelDrawer, setShowModelDrawer] = useState(false)
  const [showPartsManifest, setShowPartsManifest] = useState(false)
  const [showSpecsCard, setShowSpecsCard] = useState(false)

  const showTempToast = useCallback((msg, duration = 2800) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), duration)
  }, [])

  const applyCarDefaults = useCallback((car) => {
    applyCarDefaultsToState(car, {
      setBodyColor, setBodyFinish, setSelectedBody, setRimColor, setSelectedRim,
      setGlassColor, setSelectedGlass, setInteriorColor, setSelectedInterior,
      setSelectedWheel, setSelectedBodykit, setSelectedSpoiler, setCaliperColor,
      setBrakeDiscStyle, setRideHeightMm, setWheelOffsetMm, setLightsOn,
      setCompareStock, setSelectedParts,
    })
  }, [])

  const handleSelectWheel = useCallback((part) => {
    applyWheelSelectionState(part, setSelectedWheel, setSelectedParts)
  }, [])

  const handleToggleBodykit = useCallback((part) => {
    toggleBodykitState(part, setSelectedBodykit, setSelectedParts)
  }, [])

  const handleToggleSpoiler = useCallback((part) => {
    toggleSpoilerState(part, setSelectedSpoiler, setSelectedParts)
  }, [])

  const handleToggleHardware = useCallback((part) => {
    setSelectedParts(prev => toggleHardwareSelectionList(prev, part, setBrakeDiscStyle, setRideHeightMm))
  }, [])

  const applySavedBuildToState = useCallback((build) => {
    restoreSavedBuildState(build, {
      setSelectedModelId, setBodyColor, setSelectedBody, setBodyFinish,
      setRimColor, setSelectedRim, setGlassColor, setSelectedGlass,
      setCaliperColor, setBrakeDiscStyle, setRideHeightMm, setWheelOffsetMm,
      setWheelFinish, setInteriorColor, setSelectedInterior, setSelectedParts,
      setSelectedWheel, setSelectedBodykit, setSelectedSpoiler, setLastSavedConfig,
    }, showTempToast)
  }, [showTempToast])

  const fetchCars = useCallback(() => fetchInitialStudioCatalog(searchParams, {
    setLoadingCars, setCarError, setPartsCatalog, setCarList, setSelectedModelId,
    setBodyColor, setBodyFinish, setSelectedBody, setRimColor, setSelectedRim,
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
  }, [applyCarDefaults])

  const handleBodyColor = useCallback((color) => {
    setSelectedBody(color)
    setBodyColor(color.hex)
  }, [])

  const handleRimColor = useCallback((color) => {
    setSelectedRim(color)
    setRimColor(color.hex)
  }, [])

  const handleGlassColor = useCallback((color) => {
    setSelectedGlass(color)
    setGlassColor(color.hex)
  }, [])

  const handleInteriorColor = useCallback((color) => {
    setSelectedInterior(color)
    setInteriorColor(color.hex)
  }, [])

  const handleCustomBodyColor = useCallback((hex) => {
    setBodyColor(hex)
    setSelectedBody({ hex, name: 'Custom', finish: 'Custom' })
  }, [])

  const handleCameraPreset = useCallback((cam, label) => {
    if (label) setActiveCameraPreset(label)
    setCameraGoalPos(cam)
    setCameraAnimTick(t => t + 1)
  }, [])

  const handleToggleDock = useCallback((dockId) => {
    toggleStudioDockPanel(dockId, { shelfOpen, activeDock, autoCamEnabled }, {
      setShowModelDrawer, setShelfOpen, setActiveDock, setActiveCameraPreset, setCameraGoalPos, setCameraAnimTick,
    })
  }, [shelfOpen, activeDock, autoCamEnabled])

  const handleSelectPartCategory = useCallback((catId) => {
    selectStudioPartCategory(catId, autoCamEnabled, {
      setActivePartCategory, setActiveCameraPreset, setCameraGoalPos, setCameraAnimTick,
    })
  }, [autoCamEnabled])

  const handleRemovePart = useCallback((part) => {
    removeConfiguredPart(part, {
      handleSelectWheel, handleToggleSpoiler, handleToggleBodykit, handleToggleHardware,
    })
  }, [handleSelectWheel, handleToggleSpoiler, handleToggleBodykit, handleToggleHardware])

  const handleResetAll = useCallback(() => {
    if (!activeCar) return
    applyCarDefaults(activeCar)
    showTempToast('Vehicle reset to Factory OEM Stock specification!')
  }, [activeCar, applyCarDefaults, showTempToast])

  const handleTakeSnapshot = useCallback(() => {
    captureStudioCanvasSnapshot(canvasDomRef.current, studioTheme, activeCar?.slug, showTempToast)
  }, [activeCar, studioTheme, showTempToast])

  const isCurrentConfigSaved = Boolean(
    activeCar &&
    lastSavedConfig &&
    lastSavedConfig.carId === activeCar.id &&
    lastSavedConfig.bodyColor?.toLowerCase() === bodyColor?.toLowerCase() &&
    lastSavedConfig.rimColor?.toLowerCase() === rimColor?.toLowerCase() &&
    lastSavedConfig.glassColor?.toLowerCase() === glassColor?.toLowerCase()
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

  if (loadingCars) return <StudioLoadingScreen />
  if (carError && carList.length === 0) return <StudioErrorScreen carError={carError} onRetry={() => { void fetchCars() }} />

  if (!activeCar) return null

  const themeCfg = STUDIO_THEMES[studioTheme] || STUDIO_THEMES.DAYLIGHT_STUDIO
  const eff = getEffectiveAppearance(compareStock, activeCar, {
    bodyColor, bodyFinish, rimColor, glassColor, interiorColor, caliperColor,
    brakeDiscStyle, rideHeightMm, wheelOffsetMm, selectedWheel, selectedBodykit, selectedSpoiler,
  })

  return (
    <div
      className="text-white antialiased h-[calc(100vh-4rem)] relative w-full overflow-hidden select-none font-sans"
      style={{ background: themeCfg.bgCss }}
    >
      {!themeCfg.isLight && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{ background: 'radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,0.62) 100%)' }}
        />
      )}

      {compareStock && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-amber-500/95 text-black text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm">compare</span>
          <span>Stock OEM Preview (Before Tuning)</span>
        </div>
      )}

      <Canvas
        camera={{ position: [4.6, 1.9, 5.5], fov: 42 }}
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: 3, toneMappingExposure: themeCfg.isLight ? 1.02 : 1.2 }}
        onCreated={({ gl }) => { canvasDomRef.current = gl.domElement }}
        style={{ background: 'transparent' }}
      >
        <StudioEnvironment theme={studioTheme} />
        <StudioLights theme={studioTheme} />
        <AnimatedGrid theme={studioTheme} />
        <SmoothCameraRig targetPos={cameraGoalPos} targetLookAt={CAMERA_TARGET} animTick={cameraAnimTick} orbitRef={orbitRef} />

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
            wheelFinish={wheelFinish}
            selectedBodykit={eff.selectedBodykit}
            selectedSpoiler={eff.selectedSpoiler}
          />
          <ShowroomFloor theme={studioTheme} />
        </Suspense>

        <OrbitControls
          ref={orbitRef}
          enablePan={true}
          enableZoom={true}
          minDistance={2.5}
          maxDistance={14}
          maxPolarAngle={Math.PI / 2.05}
          target={CAMERA_TARGET}
          autoRotate={autoRotate}
          autoRotateSpeed={1.2}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>

      <StudioFloatingOverlays
        activeCar={activeCar}
        carList={carList}
        selectedModelId={selectedModelId}
        onSelectModel={handleModelSwitch}
        onNavigateCars={() => { void navigate('/cars') }}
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
        onToggleAutoRotate={() => setAutoRotate(v => !v)}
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
      />

      <StudioBottomShelf
        isOpen={shelfOpen}
        onClose={() => setShelfOpen(false)}
        activeDock={activeDock}
        activePartCategory={activePartCategory}
        onSelectPartCategory={handleSelectPartCategory}
        activeCar={activeCar}
        paintZone={paintZone}
        onPaintZoneChange={setPaintZone}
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
        onWheelFinishChange={setWheelFinish}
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
        onStudioThemeChange={setStudioTheme}
        lightsOn={lightsOn}
        onToggleLights={() => setLightsOn(v => !v)}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate(v => !v)}
        autoCamEnabled={autoCamEnabled}
        onToggleAutoCam={() => setAutoCamEnabled(v => !v)}
      />

      <SaveBuildModal
        isOpen={persistence.showSaveModal}
        onClose={() => persistence.setShowSaveModal(false)}
        activeCar={activeCar}
        savedBuildData={persistence.savedBuildData}
        buildNameInput={persistence.buildNameInput}
        onBuildNameChange={persistence.setBuildNameInput}
        onSaveBuild={persistence.handleSaveBuild}
        savingBuild={persistence.savingBuild}
        totalEstimatedCost={totalEstimatedCost}
        bodyColor={buildConfig.bodyColor}
        selectedBody={buildConfig.selectedBody}
        interiorColor={buildConfig.interiorColor}
        selectedInterior={buildConfig.selectedInterior}
        selectedWheel={buildConfig.selectedWheel}
        selectedSpoiler={buildConfig.selectedSpoiler}
        copiedLink={persistence.copiedLink}
        onCopyShareLink={persistence.handleCopyShareLink}
        isCurrentConfigSaved={persistence.isCurrentConfigSaved}
        onCreateNewCode={() => {
          setSavedBuildData(null)
          setBuildNameInput(`${activeCar.brand} ${activeCar.model} Custom Tune (New)`)
        }}
        onRequestQuote={(shareCode) => { void navigate(`/quotation?build=${shareCode}`) }}
      />

      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#10121c]/95 border border-[#6091C3]/50 text-white text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2">
          <span className="material-symbols-outlined text-[#6091C3] text-base">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
