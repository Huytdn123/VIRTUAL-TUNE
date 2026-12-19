import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useFBX, ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { WHEEL_FINISH_PRESETS, resolveWheelFinishPreset } from '../constants/configuratorPresets'

export { WHEEL_FINISH_PRESETS, resolveWheelFinishPreset }

// ─── Studio Environment Presets (Light / Dark Mode Synced 1:1) ────────────────
export const STUDIO_THEMES = {
  DAYLIGHT_STUDIO: {
    id: 'DAYLIGHT_STUDIO',
    name: 'Light Studio',
    bgCss: 'radial-gradient(ellipse 78% 48% at 50% 45%, rgba(255,255,255,0.72) 0%, rgba(242,244,247,0.18) 58%, rgba(145,152,163,0.18) 100%), linear-gradient(180deg, #c6cad0 0%, #eaedf1 28%, #f5f6f8 48%, #e2e5ea 58%, #c7ccd3 78%, #a6adb7 100%)',
    snapshotStops: ['#c6cad0', '#f5f6f8', '#a6adb7'],
    floorColor: '#dfe3e8',
    gridColor: '#475569',
    gridOpacity: 0,
    isLight: true,
    accentLight: '#e2e8f0',
    ambientIntensity: 0.78,
    shadowOpacity: 0.78,
    swatch: '#f1f5f9',
  },
  DARK_SHOWROOM: {
    id: 'DARK_SHOWROOM',
    name: 'Dark Studio',
    bgCss: 'radial-gradient(ellipse 78% 48% at 50% 45%, rgba(65, 80, 122, 0.34) 0%, rgba(24, 29, 46, 0.16) 58%, rgba(8, 10, 16, 0.2) 100%), linear-gradient(180deg, #0b0d14 0%, #151926 28%, #1d2233 48%, #161a28 58%, #0f121d 78%, #080a10 100%)',
    snapshotStops: ['#0b0d14', '#1d2233', '#080a10'],
    floorColor: '#121626',
    gridColor: '#94a3b8',
    gridOpacity: 0,
    isLight: false,
    accentLight: '#7dd3fc',
    ambientIntensity: 0.76,
    shadowOpacity: 0.85,
    swatch: '#161b2c',
  },
}

// ─── Supported 3D Real-Life Car Models ─────────────────────────────────────────
export const CAR_MODEL_FILES = {
  'ferrari-458':           '/models/ferrari.glb',
  'lamborghini-aventador': '/models/lamborghini.glb',
  'porsche-gt3':           '/models/porsche.glb',
  'mclaren-720s':          '/models/mclaren.glb',
  'bmw-m4-csl':            '/models/bmw.glb',
  'bmw-320i-f30':          '/models/bmw_f30.glb',
  'nissan-gtr':            '/models/nissan_gtr.glb',
}

// ─── Official Real-Life Aftermarket 3D Part Assets ───────────────────────────
export const PART_MODEL_FILES = {
  'wheel-work-work-vsxx': '/models/parts/ferrari-458/wheels/work-vs-xx.glb',
  'wheel-work-vsxx-19':   '/models/parts/ferrari-458/wheels/work-vs-xx.glb',
  'wheel-bbs-lm-20':      '/models/parts/ferrari-458/wheels/bbs-lm.glb',
  'spoiler-bcl-wing':     '/models/parts/ferrari-458/spoilers/big-country-labs-style-wing.glb',
  'spoiler-gt3-wing':     '/models/parts/ferrari-458/spoilers/free_gt3_spoiler_v01.fbx',
  'brakes-brembo-gt':     '/models/parts/ferrari-458/brakes/brembo-gt-brakes.glb',
  'exhaust-akrapovic':    '/models/parts/ferrari-458/exhaust/akrapovic-exhaust-tips.glb',
}

// ─── Dynamic Paint Finish Presets (3DTuning-style Clearcoat/Matte/Pearl) ──────
export const BODY_FINISH_PRESETS = {
  'Metallic': { metalness: 0.58, roughness: 0.32, clearcoat: 0.92, clearcoatRoughness: 0.10, iridescence: 0.0,  envMapIntensity: 0.85 },
  'Solid':    { metalness: 0.10, roughness: 0.24, clearcoat: 0.90, clearcoatRoughness: 0.09, iridescence: 0.0,  envMapIntensity: 0.80 },
  'Gloss':    { metalness: 0.10, roughness: 0.22, clearcoat: 0.95, clearcoatRoughness: 0.08, iridescence: 0.0,  envMapIntensity: 0.88 },
  'OEM':      { metalness: 0.42, roughness: 0.28, clearcoat: 0.92, clearcoatRoughness: 0.09, iridescence: 0.0,  envMapIntensity: 0.85 },
  'Pearl':    { metalness: 0.38, roughness: 0.26, clearcoat: 0.92, clearcoatRoughness: 0.09, iridescence: 0.85, envMapIntensity: 0.90 },
  'Satin':    { metalness: 0.35, roughness: 0.48, clearcoat: 0.18, clearcoatRoughness: 0.42, iridescence: 0.0,  envMapIntensity: 0.72 },
  'Matte':    { metalness: 0.12, roughness: 0.74, clearcoat: 0.02, clearcoatRoughness: 0.72, iridescence: 0.0,  envMapIntensity: 0.60 },
  'Custom':   { metalness: 0.52, roughness: 0.30, clearcoat: 0.92, clearcoatRoughness: 0.10, iridescence: 0.0,  envMapIntensity: 0.82 },
}

// Wheel finish presets live in ../constants/configuratorPresets (re-exported above)

// ─── Brake Disc (Rotor) Presets ───────────────────────────────────────────────
export const BRAKE_DISC_PRESETS = {
  'OEM':            { id: 'OEM',            name: 'OEM Ventilated Steel', color: '#9ca3af', metalness: 0.88, roughness: 0.32, scaleBoost: 1.0 },
  'SLOTTED':        { id: 'SLOTTED',        name: 'Slotted Racing Steel', color: '#d1d5db', metalness: 0.94, roughness: 0.20, scaleBoost: 1.07 },
  'CARBON_CERAMIC': { id: 'CARBON_CERAMIC', name: 'Carbon Ceramic Rotor', color: '#3b3e47', metalness: 0.42, roughness: 0.44, scaleBoost: 1.12 },
}

const DRACO_PATH = '/draco/gltf/'
const FERRARI_AO = '/models/ferrari_ao.png'

// Preload lightweight flagship models & Ferrari aftermarket parts
useGLTF.preload(CAR_MODEL_FILES['ferrari-458'], DRACO_PATH)
useGLTF.preload(CAR_MODEL_FILES['bmw-320i-f30'], DRACO_PATH)
useGLTF.preload(PART_MODEL_FILES['wheel-work-vsxx-19'])
useGLTF.preload(PART_MODEL_FILES['wheel-bbs-lm-20'])
useGLTF.preload(PART_MODEL_FILES['spoiler-bcl-wing'])
useFBX.preload(PART_MODEL_FILES['spoiler-gt3-wing'])
useGLTF.preload(PART_MODEL_FILES['brakes-brembo-gt'])
useGLTF.preload(PART_MODEL_FILES['exhaust-akrapovic'])

const FERRARI_WHEEL_GROUPS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']
const FERRARI_WHEEL_MOUNTS = [
  { name: 'FL', pos: [-0.956, 0.358, -1.155], rotY: -Math.PI / 2 },
  { name: 'FR', pos: [0.943,  0.360, -1.154], rotY: Math.PI / 2 },
  { name: 'RL', pos: [-0.947, 0.358, 1.495],  rotY: -Math.PI / 2 },
  { name: 'RR', pos: [0.950,  0.358, 1.496],  rotY: Math.PI / 2 },
]
const FERRARI_BRAKE_MOUNTS = [
  { name: 'FL', pos: [-0.825, 0.358, -1.155], rotY: -Math.PI / 2, scale: 0.76 },
  { name: 'FR', pos: [ 0.825, 0.360, -1.154], rotY:  Math.PI / 2, scale: 0.76 },
  { name: 'RL', pos: [-0.820, 0.358,  1.495], rotY: -Math.PI / 2, scale: 0.72 },
  { name: 'RR', pos: [ 0.820, 0.358,  1.496], rotY:  Math.PI / 2, scale: 0.72 },
]

const F30_WHEEL_ROOT_NAMES = ['ID2159', 'ID2330', 'ID2900', 'ID3174']
const F30_WHEEL_MOUNTS = [
  { name: 'FL', pos: [-0.790, 0.311, 1.446],  rotY: -Math.PI / 2, zScale: 0.78 },
  { name: 'FR', pos: [0.790,  0.311, 1.446],  rotY: Math.PI / 2,  zScale: 0.78 },
  { name: 'RL', pos: [-0.812, 0.306, -1.227], rotY: -Math.PI / 2, zScale: 0.90 },
  { name: 'RR', pos: [0.812,  0.306, -1.227], rotY: Math.PI / 2,  zScale: 0.90 },
]
const F30_GRILLE_SLAT_IDS = new Set(['ID1601', 'ID2398'])
const F30_WINDOW_TRIM_IDS = new Set(['ID1714', 'ID1850', 'ID1874', 'ID1882', 'ID2469', 'ID2605', 'ID2629', 'ID2637'])
const F30_MIRROR_ARM_IDS = new Set(['ID1754', 'ID2509'])
const F30_MIRROR_CAP_IDS = new Set(['ID1786', 'ID2541'])
const F30_BUMPER_BACKFACE_IDS = new Set([
  'ID910', 'ID926', 'ID946', 'ID972', 'ID980',
  'ID1056', 'ID1072', 'ID1088', 'ID1112', 'ID1120',
])
const F30_BUMPER_BACKFACE_MATS = new Set(['color_008', 'color_006', 'color_009', 'burnt_umber_1'])
const UNWANTED_POST_NODES = new Set([
  'Box003_6',
  'Box007_7',
  'Box001_9',
  'bcl_type_wing004_4',
  'Object_12',
  'Object_14',
  'Object_18',
  'Object_8',
])

function createBclWingMountGroup(bclWingGLB, opts) {
  if (!bclWingGLB?.scene) return null
  const { name, scale, position, rotY = 0, carbonMaterial = null } = opts
  const wingMountGroup = new THREE.Group()
  wingMountGroup.name = name
  const wingClone = bclWingGLB.scene.clone(true)
  wingClone.traverse((child) => {
    if (UNWANTED_POST_NODES.has(child.name)) {
      child.visible = false
      return
    }
    if (!child.isMesh) return
    child.castShadow = true
    child.receiveShadow = true
    if (carbonMaterial) {
      child.material = carbonMaterial
    } else if (child.material) {
      child.material = child.material.clone()
      child.material.color.set('#18181c')
      child.material.metalness = 0.82
      child.material.roughness = 0.22
      child.material.needsUpdate = true
    }
  })
  if (rotY !== 0) wingClone.rotation.y = rotY
  wingClone.scale.set(scale, scale, scale)
  wingMountGroup.add(wingClone)
  wingMountGroup.position.set(...position)
  return wingMountGroup
}

function samplePanelOrientation(mesh, pos, norm, index, triCount) {
  const detNegative = mesh.matrixWorld.determinant() < 0
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  const ab = new THREE.Vector3()
  const ac = new THREE.Vector3()
  const geoN = new THREE.Vector3()
  const vN = new THREE.Vector3()
  const outward = new THREE.Vector3()
  const spine = new THREE.Vector3()

  let normalOutwardSum = 0
  let frontFaceOutwardSum = 0
  const step = Math.max(1, Math.floor(triCount / 36))

  for (let t = 0; t < triCount; t += step) {
    const i0 = index ? index.getX(t * 3) : t * 3
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2
    a.fromBufferAttribute(pos, i0).applyMatrix4(mesh.matrixWorld)
    b.fromBufferAttribute(pos, i1).applyMatrix4(mesh.matrixWorld)
    c.fromBufferAttribute(pos, i2).applyMatrix4(mesh.matrixWorld)

    ab.subVectors(b, a)
    ac.subVectors(c, a)
    geoN.crossVectors(ab, ac)
    if (geoN.lengthSq() < 1e-12) continue
    geoN.normalize()
    // Three.js switches gl.frontFace to CW when matrixWorld.determinant() < 0
    if (detNegative) geoN.negate()

    vN.fromBufferAttribute(norm, i0).applyMatrix3(normalMatrix).normalize()

    const clampedZ = Math.max(-1.65, Math.min(1.65, a.z))
    spine.set(0, 0.48, clampedZ)
    outward.subVectors(a, spine).normalize()

    normalOutwardSum += vN.dot(outward)
    frontFaceOutwardSum += geoN.dot(outward)
  }

  return {
    flipNormal: normalOutwardSum < 0,
    flipWinding: frontFaceOutwardSum < 0,
  }
}

function invertGeometryNormals(clonedGeo) {
  const cNorm = clonedGeo.getAttribute('normal')
  if (!cNorm) return
  for (let i = 0; i < cNorm.count; i++) {
    cNorm.setXYZ(i, -cNorm.getX(i), -cNorm.getY(i), -cNorm.getZ(i))
  }
  cNorm.needsUpdate = true
}

function invertGeometryWinding(clonedGeo) {
  const cIdx = clonedGeo.getIndex()
  if (cIdx) {
    const arr = cIdx.array
    for (let k = 0; k + 2 < arr.length; k += 3) {
      const tmp = arr[k + 1]
      arr[k + 1] = arr[k + 2]
      arr[k + 2] = tmp
    }
    cIdx.needsUpdate = true
    return
  }
  for (const attrName of Object.keys(clonedGeo.attributes)) {
    const attr = clonedGeo.attributes[attrName]
    const itemSize = attr.itemSize
    const arr = attr.array
    for (let k = 0; k + 2 < attr.count; k += 3) {
      for (let j = 0; j < itemSize; j++) {
        const idx1 = (k + 1) * itemSize + j
        const idx2 = (k + 2) * itemSize + j
        const tmp = arr[idx1]
        arr[idx1] = arr[idx2]
        arr[idx2] = tmp
      }
    }
    attr.needsUpdate = true
  }
}

function normalizeF30PanelOrientation(mesh) {
  const geo = mesh?.geometry
  if (!geo) return
  const pos = geo.getAttribute('position')
  const norm = geo.getAttribute('normal')
  if (!pos || !norm || pos.count < 3) return
  const index = geo.getIndex()
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3)
  if (triCount === 0) return

  const { flipNormal, flipWinding } = samplePanelOrientation(mesh, pos, norm, index, triCount)
  if (!flipNormal && !flipWinding) return

  const clonedGeo = geo.clone()
  if (flipNormal) invertGeometryNormals(clonedGeo)
  if (flipWinding) invertGeometryWinding(clonedGeo)
  mesh.geometry = clonedGeo
}

function createCarbonWeaveTexture() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 16
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#111216'
  ctx.fillRect(0, 0, 16, 16)
  for (let y = 0; y < 16; y += 2) {
    for (let x = 0; x < 16; x += 2) {
      const diag = ((x + y) / 2) % 4
      ctx.fillStyle = diag < 2 ? '#23252d' : '#14151a'
      ctx.fillRect(x, y, 2, 2)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(36, 36)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createCarbonDucktailMesh(material) {
  // Arched F30 M-Performance trunk lip profile sitting on top trailing decklid edge (above BMW roundel & taillights)
  const shape = new THREE.Shape()
  shape.moveTo(-0.55, 0)
  shape.quadraticCurveTo(0, 0.036, 0.55, 0)
  shape.lineTo(0.51, -0.055)
  shape.quadraticCurveTo(0, -0.025, -0.51, -0.055)
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 24,
  })
  // Tilt cleanly upward & rearward along trunk decklid slope
  geo.rotateX(-Math.PI * 0.34)
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.position.set(0, 0.948, -2.075)
  mesh.name = 'custom_f30_ducktail_lip'
  return mesh
}

function createF30CarbonAeroGroup(material) {
  const group = new THREE.Group()
  group.name = 'custom_f30_carbon_aero'

  // 1. Contoured Front M-Performance Carbon Splitter Lip (hugs lower chin at Y=0.174, Z=1.78..2.155)
  const lipShape = new THREE.Shape()
  lipShape.moveTo(-0.74, 1.78)
  lipShape.lineTo(0.74, 1.78)
  lipShape.lineTo(0.72, 2.02)
  lipShape.quadraticCurveTo(0.45, 2.14, 0, 2.155)
  lipShape.quadraticCurveTo(-0.45, 2.14, -0.72, 2.02)
  lipShape.closePath()
  const frontLipGeo = new THREE.ExtrudeGeometry(lipShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 20,
  })
  frontLipGeo.rotateX(Math.PI / 2)
  const frontLip = new THREE.Mesh(frontLipGeo, material)
  frontLip.position.set(0, 0.176, 0)
  frontLip.castShadow = true
  frontLip.receiveShadow = true
  group.add(frontLip)

  // Subtle side splitter winglets hugging bumper corners
  const frontWingletGeo = new THREE.BoxGeometry(0.018, 0.036, 0.14)
  ;[-0.725, 0.725].forEach((x) => {
    const w = new THREE.Mesh(frontWingletGeo, material)
    w.position.set(x, 0.195, 1.98)
    w.castShadow = true
    group.add(w)
  })

  // 2. Rocker Side Skirt Extensions (tuck cleanly under F30 sill X=±0.785, Z=-0.85..+1.06)
  const skirtGeo = new THREE.BoxGeometry(0.095, 0.020, 1.91)
  const rearSkirtFinGeo = new THREE.BoxGeometry(0.016, 0.052, 0.16)
  ;[-1, 1].forEach((sign) => {
    const skirt = new THREE.Mesh(skirtGeo, material)
    skirt.position.set(sign * 0.785, 0.168, 0.105)
    skirt.castShadow = true
    skirt.receiveShadow = true
    group.add(skirt)

    const fin = new THREE.Mesh(rearSkirtFinGeo, material)
    fin.position.set(sign * 0.822, 0.196, -0.76)
    fin.castShadow = true
    group.add(fin)
  })

  // 3. Curved Rear Diffuser Valance + 4 Aero Fins following F30 rear bumper contour
  const diffShape = new THREE.Shape()
  diffShape.moveTo(-0.56, -2.01)
  diffShape.lineTo(0.56, -2.01)
  diffShape.lineTo(0.55, -2.06)
  diffShape.quadraticCurveTo(0, -2.175, -0.55, -2.06)
  diffShape.closePath()
  const diffGeo = new THREE.ExtrudeGeometry(diffShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  })
  diffGeo.rotateX(Math.PI / 2)
  const diff = new THREE.Mesh(diffGeo, material)
  diff.position.set(0, 0.252, 0)
  diff.castShadow = true
  group.add(diff)

  const finSpecs = [
    { x: -0.34, z: -2.085 },
    { x: -0.13, z: -2.115 },
    { x:  0.13, z: -2.115 },
    { x:  0.34, z: -2.085 },
  ]
  const finGeo = new THREE.BoxGeometry(0.016, 0.062, 0.11)
  finSpecs.forEach(({ x, z }) => {
    const fin = new THREE.Mesh(finGeo, material)
    fin.position.set(x, 0.222, z)
    fin.castShadow = true
    group.add(fin)
  })

  return group
}

function createGt3WingMountGroup(gt3WingFBX) {
  if (!gt3WingFBX) return null
  const gt3MountGroup = new THREE.Group()
  gt3MountGroup.name = 'custom_spoiler_gt3_wing'

  const wingClone = gt3WingFBX.clone(true)
  const carbonBladeMaterial = new THREE.MeshPhysicalMaterial({
    name: 'gt3_carbon_blade',
    color: new THREE.Color('#18181c'),
    metalness: 0.85,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.5,
  })
  const bracketMaterial = new THREE.MeshStandardMaterial({
    name: 'gt3_swan_neck_brackets',
    color: new THREE.Color('#151517'),
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.2,
  })

  wingClone.traverse((child) => {
    if (!child.isMesh) return
    child.castShadow = true
    child.receiveShadow = true
    const meshName = (child.name || '').toLowerCase()
    child.material = (meshName.includes('plane007') || meshName.includes('plane004') || meshName.includes('plane008'))
      ? bracketMaterial
      : carbonBladeMaterial
  })

  const scale = 0.0090
  wingClone.scale.set(scale, scale, scale)
  wingClone.rotation.y = Math.PI
  wingClone.position.set(0, -88.192 * scale, 12.69 * scale)
  gt3MountGroup.add(wingClone)
  gt3MountGroup.position.set(0, 0.885, 1.82)
  return gt3MountGroup
}

function createBbsLmWheelMountGroup(bbsLmGLB, mount, finishPreset, customColor = null, scaleFactor = 1) {
  if (!bbsLmGLB?.scene) return null
  const mountContainer = new THREE.Group()
  mountContainer.name = `custom_bbs_lm_${mount.name}`
  mountContainer.position.set(...mount.pos)
  mountContainer.rotation.set(0, mount.rotY, 0)
  mountContainer.scale.set(scaleFactor, scaleFactor, scaleFactor * (mount.zScale || 1))

  const wheelClone = bbsLmGLB.scene.clone(true)
  const bbsScale = 0.1387
  wheelClone.scale.set(bbsScale, bbsScale, bbsScale)
  wheelClone.rotation.set(Math.PI / 2, 0, 0)
  wheelClone.position.set(0, 0, -0.0216)

  wheelClone.traverse((c) => {
    if (!c.isMesh) return
    const n = (c.name || '').toLowerCase()
    if (n.includes('cylinder') || c.material?.name === 'Material.003') {
      c.visible = false
      return
    }
    c.castShadow = true
    c.receiveShadow = true
    if (c.material?.name === 'Material.002') {
      c.material = c.material.clone()
      c.material.map = null
      c.material.color.set(customColor || finishPreset.hex)
      c.material.metalness = finishPreset.metalness ?? 0.85
      c.material.roughness = finishPreset.roughness ?? 0.22
      c.material.needsUpdate = true
    }
  })

  mountContainer.add(wheelClone)
  return mountContainer
}

function createTe37WheelMountGroup(mount, scaleFactor, finishPreset, customColor = null) {
  const wheelHex = customColor || finishPreset.hex
  const rimMat = new THREE.MeshStandardMaterial({
    name: 'te37_forged_alloy',
    color: new THREE.Color(wheelHex),
    metalness: finishPreset.metalness ?? 0.85,
    roughness: finishPreset.roughness ?? 0.28,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  })
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14161a'),
    metalness: 0.6,
    roughness: 0.45,
  })
  const chromeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e8f0'),
    metalness: 0.94,
    roughness: 0.16,
    envMapIntensity: 1.5,
  })

  const mountContainer = new THREE.Group()
  mountContainer.name = `custom_te37_wheel_${mount.name}`
  mountContainer.position.set(...mount.pos)
  mountContainer.rotation.set(0, mount.rotY, 0)
  mountContainer.scale.set(scaleFactor, scaleFactor, scaleFactor * (mount.zScale || 1))

  const lipProfile = [
    new THREE.Vector2(0.278, -0.215),
    new THREE.Vector2(0.278, 0.011),
    new THREE.Vector2(0.264, 0.012),
    new THREE.Vector2(0.258, -0.005),
    new THREE.Vector2(0.253, -0.022),
    new THREE.Vector2(0.244, -0.036),
    new THREE.Vector2(0.244, -0.206),
    new THREE.Vector2(0.275, -0.215),
    new THREE.Vector2(0.278, -0.215),
  ]
  const barrelGeo = new THREE.LatheGeometry(lipProfile, 48)
  barrelGeo.rotateX(Math.PI / 2)
  const barrelMesh = new THREE.Mesh(barrelGeo, rimMat)
  barrelMesh.castShadow = true
  barrelMesh.receiveShadow = true
  mountContainer.add(barrelMesh)

  const lipTrim = new THREE.Mesh(new THREE.TorusGeometry(0.261, 0.0024, 10, 48), chromeMat)
  lipTrim.position.set(0, 0, 0.006)
  mountContainer.add(lipTrim)

  const spokeShape = new THREE.Shape()
  spokeShape.moveTo(-0.027, 0.064)
  spokeShape.lineTo(0.027, 0.064)
  spokeShape.lineTo(0.024, 0.145)
  spokeShape.lineTo(0.030, 0.257)
  spokeShape.lineTo(-0.030, 0.257)
  spokeShape.lineTo(-0.024, 0.145)
  spokeShape.closePath()

  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  })
  for (let i = 0; i < 6; i++) {
    const spokePivot = new THREE.Group()
    spokePivot.rotation.z = (i * Math.PI) / 3
    const spokeMesh = new THREE.Mesh(spokeGeo.clone(), rimMat)
    spokeMesh.rotation.x = 0.175
    spokeMesh.position.set(0, 0, -0.059)
    spokeMesh.castShadow = true
    spokeMesh.receiveShadow = true
    spokePivot.add(spokeMesh)
    mountContainer.add(spokePivot)
  }
  spokeGeo.dispose()

  const hubGeo = new THREE.CylinderGeometry(0.088, 0.092, 0.024, 36)
  hubGeo.rotateX(Math.PI / 2)
  const hubMesh = new THREE.Mesh(hubGeo, rimMat)
  hubMesh.position.set(0, 0, -0.055)
  hubMesh.castShadow = true
  hubMesh.receiveShadow = true
  mountContainer.add(hubMesh)

  const lugBowlGeo = new THREE.CylinderGeometry(0.068, 0.070, 0.006, 36)
  lugBowlGeo.rotateX(Math.PI / 2)
  const lugBowl = new THREE.Mesh(lugBowlGeo, darkRecessMat)
  lugBowl.position.set(0, 0, -0.042)
  mountContainer.add(lugBowl)

  const capGeo = new THREE.CylinderGeometry(0.031, 0.033, 0.014, 28)
  capGeo.rotateX(Math.PI / 2)
  const capMesh = new THREE.Mesh(capGeo, darkRecessMat)
  capMesh.position.set(0, 0, -0.040)
  mountContainer.add(capMesh)

  const capBezel = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0022, 10, 28), chromeMat)
  capBezel.position.set(0, 0, -0.033)
  mountContainer.add(capBezel)

  const lugGeo = new THREE.CylinderGeometry(0.0085, 0.0095, 0.016, 6)
  lugGeo.rotateX(Math.PI / 2)
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5
    const lug = new THREE.Mesh(lugGeo.clone(), chromeMat)
    lug.position.set(Math.cos(a) * 0.054, Math.sin(a) * 0.054, -0.038)
    lug.castShadow = true
    mountContainer.add(lug)
  }
  lugGeo.dispose()

  return mountContainer
}

function disposeThreeGroup(group) {
  if (!group) return
  group.traverse((child) => {
    if (child.isMesh && child.geometry) {
      child.geometry.dispose()
    }
  })
}

function configureAftermarketWheelClone(wheelClone, mount, scaleVal, finishPreset, isBbsStyle, customColor = null) {
  wheelClone.name = `custom_wheel_${mount.name}`
  wheelClone.position.set(...mount.pos)
  wheelClone.rotation.set(0, mount.rotY, 0)
  wheelClone.scale.set(scaleVal, scaleVal, mount.zScale || scaleVal)
  wheelClone.traverse((c) => {
    if (!c.isMesh) return
    c.castShadow = true
    c.receiveShadow = true
    if (c.material?.name === 'paint' || c.material?.name === 'material') {
      c.material = c.material.clone()
      c.material.color.set(customColor || finishPreset.hex)
      c.material.metalness = finishPreset.metalness
      c.material.roughness = finishPreset.roughness
      c.material.needsUpdate = true
    } else if (isBbsStyle && c.material?.name === 'chrome') {
      c.material = c.material.clone()
      c.material.color.set('#d4d4d8')
      c.material.metalness = 0.92
      c.material.roughness = 0.18
      c.material.needsUpdate = true
    }
  })
}

const FERRARI_RIM_NODES = new Set(['rim_fl', 'rim_fr', 'rim_rr', 'rim_rl', 'wheel'])
const FERRARI_INTERIOR_NODES = new Set(['leather', 'steering_leather', 'trim', 'steering_trim'])
const F30_PLATE_MATS = new Set(['material', 'material_0', 'material_6', 'material_8'])
const F30_FRONT_LIGHT_MATS = new Set(['color_001', 'color_e01', 'color_c03'])
const F30_REAR_LIGHT_MATS = new Set(['darkred', 'color_a01', 'color_a11', 'color_a06'])

function createF30AuxiliaryMaterials() {
  return {
    darkInner: new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.92, metalness: 0.04, side: THREE.DoubleSide }),
    trim: new THREE.MeshStandardMaterial({ color: '#15161b', roughness: 0.52, metalness: 0.18, side: THREE.DoubleSide }),
    frontLens: new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }),
    tailLens: new THREE.MeshPhysicalMaterial({ color: '#7f1d1d', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }),
    muffler: new THREE.MeshStandardMaterial({ color: '#252730', metalness: 0.65, roughness: 0.48, side: THREE.DoubleSide }),
  }
}

function collectF30WheelAndFarbeSets(clonedScene) {
  const f30WheelMeshes = new Set()
  const f30FarbeIds = new Set()
  F30_WHEEL_ROOT_NAMES.forEach((wName) => {
    const wNode = clonedScene.getObjectByName(wName)
    if (!wNode) return
    wNode.userData.origPos ??= wNode.position.clone()
    wNode.traverse((wc) => {
      if (wc.isMesh) f30WheelMeshes.add(wc)
    })
  })
  clonedScene.traverse((node) => {
    if ((node.name === 'ID2240' || node.name === 'ID3088') && !node.userData.origPos) {
      node.userData.origPos = node.position.clone()
      node.userData.origScale = node.scale.clone()
    }
    if (node.isMesh && (node.material?.name || '').toLowerCase() === 'farbe_body') {
      const idMatch = /^(ID\d+)_/.exec(node.name || '')
      if (idMatch) f30FarbeIds.add(idMatch[1])
    }
  })
  return { f30WheelMeshes, f30FarbeIds }
}

function applyF30WheelChildMaterial(child, matName, mats) {
  if (matName === '0137_black') {
    child.material = child.material.clone()
    child.material.color.set('#141518')
    child.material.roughness = 0.85
    child.material.metalness = 0.04
    child.material.side = THREE.DoubleSide
    child.material.needsUpdate = true
    child.userData.f30WheelRole = 'tire'
  } else if (matName === 'black_plastic1') {
    child.material = mats.caliperMaterial
    child.userData.f30WheelRole = 'caliper'
  } else if (matName === 'rotor1') {
    child.material = mats.rotorMaterial
    child.userData.f30WheelRole = 'rotor'
  } else if (matName === 'charcoal') {
    child.visible = false
    child.userData.f30WheelRole = 'hiddenBackface'
  } else if (matName === 'rims1') {
    child.material = mats.detailsMaterial
    child.userData.f30WheelRole = 'oemRim'
  } else {
    child.userData.f30WheelRole = 'oemRim'
  }
}

function applyF30BaseSurfaceMaterial(child, matName, mats, aux) {
  if (matName === 'farbe_body') {
    child.material = mats.bodyMaterial
  } else if (matName === 'material_2') {
    child.material = mats.glassMaterial
  } else if (matName === 'material_7') {
    child.material = aux.darkInner
  } else if (matName === 'material_3') {
    child.material = aux.muffler
  } else if (matName === 'translucent_glass_gray' || matName === 'translucent_glass_green_dark') {
    const isRearLens = /2335|2369|2377|1524|1538|1572|1580/.test(child.name || '')
    child.material = isRearLens ? aux.tailLens : aux.frontLens
  } else if (F30_FRONT_LIGHT_MATS.has(matName)) {
    child.material = child.material.clone()
    child.material.side = THREE.DoubleSide
    child.userData.lightRole = 'front'
  } else if (F30_REAR_LIGHT_MATS.has(matName)) {
    child.material = child.material.clone()
    child.material.side = THREE.DoubleSide
    child.userData.lightRole = 'rear'
  }
}

function applyF30SpecialNodeMaterial(child, idPrefix, matName, mats, aux) {
  if (F30_GRILLE_SLAT_IDS.has(idPrefix)) {
    if (matName === 'farbe_body') child.visible = false
    else if (matName === 'charcoal') child.material = aux.trim
    return true
  }
  if (F30_WINDOW_TRIM_IDS.has(idPrefix) || F30_MIRROR_ARM_IDS.has(idPrefix)) {
    if (matName === 'farbe_body') child.visible = false
    else if (matName === 'color_008_1') child.material = aux.trim
    return true
  }
  if (F30_MIRROR_CAP_IDS.has(idPrefix)) {
    if (matName === 'material_7') child.visible = false
    else if (matName === 'farbe_body') {
      child.material = mats.bodyMaterial
      child.userData.f30MirrorCap = true
    }
    return true
  }
  return false
}

function applyF30MeshMaterial(child, matName, sets, mats, aux, platesToRemove) {
  const idMatch = /^(ID\d+)_/.exec(child.name || '')
  const idPrefix = idMatch ? idMatch[1] : ''

  if (F30_PLATE_MATS.has(matName)) {
    platesToRemove.push(child)
    return
  }
  if (sets.f30WheelMeshes.has(child)) {
    applyF30WheelChildMaterial(child, matName, mats)
    return
  }
  if (applyF30SpecialNodeMaterial(child, idPrefix, matName, mats, aux)) {
    return
  }

  const isCoplanarBackface =
    (matName === 'material_7' && sets.f30FarbeIds.has(idPrefix)) ||
    (F30_BUMPER_BACKFACE_IDS.has(idPrefix) && F30_BUMPER_BACKFACE_MATS.has(matName))
  if (isCoplanarBackface) {
    child.visible = false
    return
  }

  applyF30BaseSurfaceMaterial(child, matName, mats, aux)
}

function applyFerrariMeshMaterial(child, nodeName, mats) {
  const parentName = (child.parent?.name || '').toLowerCase()
  if (nodeName === 'body') {
    child.material = mats.bodyMaterial
  } else if (nodeName === 'glass') {
    child.material = mats.glassMaterial
  } else if (FERRARI_INTERIOR_NODES.has(nodeName)) {
    child.material = mats.interiorMaterial
  } else if (FERRARI_RIM_NODES.has(nodeName)) {
    child.material = mats.detailsMaterial
  } else if (nodeName === 'brake' && parentName.startsWith('wheel_')) {
    child.userData.ferrariWheelRotor = true
    child.userData.origScale ??= child.scale.clone()
    child.material = mats.rotorMaterial
  } else if (nodeName === 'lights') {
    child.material = child.material.clone()
    child.userData.lightRole = 'front'
  } else if (nodeName === 'leds') {
    child.material = child.material.clone()
    child.userData.lightRole = 'led'
  } else if (nodeName === 'lights_red' || nodeName === 'brakes') {
    child.material = child.material.clone()
    child.userData.lightRole = 'rear'
  }
}

function applyLamboMaterial(child, nodeName, matName, mats) {
  if (nodeName.includes('_t0b_')) { child.visible = false; return }
  if (matName.includes('mt_body') || matName.includes('mt_mirrorcover') || nodeName.includes('orvm') || nodeName.includes('mirror')) {
    child.material = mats.bodyMaterial
  } else if (matName.includes('mt_alloywheels') || matName.includes('mt_brakecaliper')) {
    child.material = mats.detailsMaterial
  } else if (matName.includes('mt_windscreens') || matName.includes('mt_glass')) {
    child.material = mats.glassMaterial
  }
}

function applyPorscheMaterial(child, nodeName, matName, mats) {
  const isGlass = /boot\.?004|window|windshield/.test(nodeName) || matName === 'window' || matName === 'glass'
  if (isGlass) { child.material = mats.glassMaterial; return }
  if ((nodeName.includes('cylinder') || nodeName.includes('wheel') || nodeName.includes('rim')) && matName === 'silver') {
    child.material = mats.detailsMaterial
    return
  }
  if (matName === 'paint' || /^(boot\.?00[1258]|plane\.?00[234])/i.test(nodeName)) {
    child.material = mats.bodyMaterial
  }
}

function applyMcLarenMaterial(child, nodeName, matName, mats) {
  if (matName === 'material' || matName.includes('carpaint') || nodeName.includes('mirror') || matName.includes('mirror')) {
    child.material = mats.bodyMaterial
  } else if (matName === 'details' || matName === 'chrome' || nodeName.includes('rim')) {
    child.material = mats.detailsMaterial
  } else if (matName.includes('windows') || matName.includes('clear_glass')) {
    child.material = mats.glassMaterial
  }
}

function applyBmwGenericMaterial(child, nodeName, matName, mats) {
  if (matName.includes('car paint') || matName.includes('wire_228153184') || nodeName.includes('mirror')) {
    child.material = mats.bodyMaterial
  } else if (matName.includes('rims') || matName.includes('metalparts')) {
    child.material = mats.detailsMaterial
  } else if (matName.includes('glass') || matName.includes('stuklo')) {
    child.material = mats.glassMaterial
  }
}

function applyNissanMaterial(child, nodeName, matName, mats) {
  if (matName.includes('bodycolor') || nodeName.includes('body') || nodeName.includes('mirror')) {
    child.material = mats.bodyMaterial
  } else if (matName.includes('brakerotor') || nodeName.includes('wheel') || nodeName.includes('rim')) {
    child.material = mats.detailsMaterial
  } else if (nodeName.includes('glass') || nodeName.includes('window')) {
    child.material = mats.glassMaterial
  }
}

function applyGenericBrandMaterial(child, nodeName, matName, flags, mats) {
  if (flags.isLambo) applyLamboMaterial(child, nodeName, matName, mats)
  else if (flags.isPorsche) applyPorscheMaterial(child, nodeName, matName, mats)
  else if (flags.isMcLaren) applyMcLarenMaterial(child, nodeName, matName, mats)
  else if (flags.isBMW) applyBmwGenericMaterial(child, nodeName, matName, mats)
  else if (flags.isNissan) applyNissanMaterial(child, nodeName, matName, mats)
}

function stripRemovedLicensePlates(platesToRemove) {
  platesToRemove.forEach((mesh) => {
    mesh.visible = false
    if (mesh.material) {
      mesh.material.visible = false
      mesh.material.opacity = 0
      mesh.material.transparent = true
    }
    mesh.parent?.remove(mesh)
  })
}

function orientNormalizeAndGroundScene(clonedScene, flags) {
  const customGroup = clonedScene.getObjectByName('VirtualTune_Custom_Parts')
  if (customGroup) clonedScene.remove(customGroup)

  if (!clonedScene.userData.isNormalized) {
    clonedScene.position.set(0, 0, 0)
    clonedScene.scale.set(1, 1, 1)
    clonedScene.rotation.set(0, 0, 0)

    if (flags.isFerrari) {
      clonedScene.rotation.y = Math.PI
    } else if (flags.isBmwF30) {
      clonedScene.rotation.x = -Math.PI / 2
    } else {
      const rawSize = new THREE.Box3().setFromObject(clonedScene).getSize(new THREE.Vector3())
      if (rawSize.x > rawSize.z * 1.2) {
        clonedScene.rotation.y = Math.PI / 2
      }
    }

    const orientedSize = new THREE.Box3().setFromObject(clonedScene).getSize(new THREE.Vector3())
    const scale = 4.4 / Math.max(orientedSize.x, orientedSize.z, 0.01)
    clonedScene.scale.set(scale, scale, scale)
    clonedScene.updateMatrixWorld(true)

    const finalBox = new THREE.Box3().setFromObject(clonedScene)
    const center = finalBox.getCenter(new THREE.Vector3())
    let groundMinY = finalBox.min.y
    if (flags.isFerrari) {
      const tireBox = new THREE.Box3()
      let foundTire = false
      clonedScene.traverse((child) => {
        if (child.isMesh && (child.name || '').toLowerCase() === 'tire') {
          tireBox.expandByObject(child)
          foundTire = true
        }
      })
      if (foundTire && Number.isFinite(tireBox.min.y)) groundMinY = tireBox.min.y
    } else if (flags.isMcLaren) {
      const tireBox = new THREE.Box3()
      let foundTire = false
      clonedScene.traverse((child) => {
        if (child.isMesh && (/tyre|tire/i.test(child.name || '') || (child.material?.name || '').toLowerCase() === 'tyre')) {
          tireBox.expandByObject(child)
          foundTire = true
        }
      })
      if (foundTire && Number.isFinite(tireBox.min.y)) groundMinY = tireBox.min.y
    } else if (flags.isNissan) {
      const tireBox = new THREE.Box3()
      let foundTire = false
      clonedScene.traverse((child) => {
        if (child.isMesh && /^GTR[._]?(122|042)$/i.test(child.name || '')) {
          tireBox.expandByObject(child)
          foundTire = true
        }
      })
      if (foundTire && Number.isFinite(tireBox.min.y)) groundMinY = tireBox.min.y
    }

    clonedScene.position.set(-center.x, -groundMinY, -center.z)
    clonedScene.userData.baseY = clonedScene.position.y
    clonedScene.userData.modelScale = scale
    clonedScene.userData.isNormalized = true

    if (flags.isFerrari) {
      FERRARI_WHEEL_GROUPS.forEach((wName) => {
        const wNode = clonedScene.getObjectByName(wName)
        if (wNode && !wNode.userData.origPos) {
          wNode.userData.origPos = wNode.position.clone()
        }
      })
    }
  }

  if (customGroup) clonedScene.add(customGroup)
  return clonedScene.userData.baseY ?? clonedScene.position.y
}

function applyF30StanceAndRotors(clonedScene, rideHeightMm, wheelOffsetMm, brakeDiscStyle) {
  const dropMeters = Math.max(0, Math.min(0.045, Math.abs(rideHeightMm) * 0.001))
  const spacerMeters = Math.max(0, Math.min(0.03, (wheelOffsetMm || 0) * 0.0012))
  const zUnitPerMeter = 1 / 0.01765
  const xUnitPerMeter = 1 / 0.01697

  F30_WHEEL_ROOT_NAMES.forEach((wName) => {
    const wNode = clonedScene.getObjectByName(wName)
    if (!wNode?.userData?.origPos) return
    wNode.position.copy(wNode.userData.origPos)
    wNode.position.z += dropMeters * zUnitPerMeter
    wNode.position.x -= spacerMeters * xUnitPerMeter
  })

  const discPreset = BRAKE_DISC_PRESETS[brakeDiscStyle] || BRAKE_DISC_PRESETS['OEM']
  const rotorNodes = []
  clonedScene.traverse((node) => {
    if ((node.name === 'ID2240' || node.name === 'ID3088') && node.userData.origPos) {
      rotorNodes.push(node)
    }
  })

  rotorNodes.forEach((rNode) => {
    rNode.position.copy(rNode.userData.origPos)
    if (rNode.userData.origScale) rNode.scale.copy(rNode.userData.origScale)
    else rNode.scale.set(1, 1, 1)
  })

  if (discPreset.scaleBoost === 1 || rotorNodes.length === 0) return

  clonedScene.updateMatrixWorld(true)
  const baseCenters = rotorNodes.map((rNode) =>
    new THREE.Box3().setFromObject(rNode).getCenter(new THREE.Vector3())
  )
  const s = discPreset.scaleBoost
  rotorNodes.forEach((rNode) => {
    const baseScale = rNode.userData.origScale
    if (baseScale) rNode.scale.set(baseScale.x * s, baseScale.y * s, baseScale.z * s)
    else rNode.scale.set(s, s, s)
  })
  clonedScene.updateMatrixWorld(true)
  rotorNodes.forEach((rNode, idx) => {
    if (!rNode.parent) return
    const scaledCenter = new THREE.Box3().setFromObject(rNode).getCenter(new THREE.Vector3())
    const p0 = rNode.parent.worldToLocal(baseCenters[idx].clone())
    const p1 = rNode.parent.worldToLocal(scaledCenter)
    rNode.position.add(p0.sub(p1))
  })
}

const FERRARI_PART_GROUP_SKIP = new Set(['tire', 'tyre', 'brake', 'caliper', 'disc'])

function applyFerrariStanceAndRotors(clonedScene, rideHeightMm, wheelOffsetMm, brakeDiscStyle) {
  const modelScale = clonedScene.userData?.modelScale || 1
  const dropLocal = Math.max(0, Math.min(0.045, Math.abs(rideHeightMm) * 0.001)) / modelScale
  const spacerLocal = Math.max(0, Math.min(0.03, (wheelOffsetMm || 0) * 0.0012)) / modelScale

  FERRARI_WHEEL_GROUPS.forEach((wName) => {
    const wNode = clonedScene.getObjectByName(wName)
    if (!wNode?.userData?.origPos) return
    wNode.position.copy(wNode.userData.origPos)
    wNode.position.y += dropLocal
    const sideSign = wName.endsWith('l') ? -1 : 1
    wNode.position.x += sideSign * spacerLocal
  })

  const discPreset = BRAKE_DISC_PRESETS[brakeDiscStyle] || BRAKE_DISC_PRESETS['OEM']
  const s = discPreset.scaleBoost || 1
  clonedScene.traverse((child) => {
    if (child.userData?.ferrariWheelRotor) {
      const base = child.userData.origScale
      if (base) child.scale.set(base.x, base.y * s, base.z * s)
      else child.scale.set(1, s, s)
    }
  })
}

const FERRARI_EXHAUST_TIP_NODES = new Set(['metal', 'chrome'])

function hideFerrariOemExhaustTips(clonedScene, isAkrapovicExhaust) {
  clonedScene.updateMatrixWorld(true)
  const invSceneWorld = new THREE.Matrix4().copy(clonedScene.matrixWorld).invert()
  const toSceneLocal = new THREE.Matrix4()
  const v0 = new THREE.Vector3()
  const v1 = new THREE.Vector3()
  const v2 = new THREE.Vector3()

  clonedScene.traverse((child) => {
    if (!child.isMesh || !FERRARI_EXHAUST_TIP_NODES.has((child.name || '').toLowerCase())) return
    const geo = child.geometry
    const pos = geo?.attributes?.position
    if (!pos) return

    if (!child.userData.origIndexSaved) {
      const existingIdx = geo.getIndex()
      child.userData.origIndex = existingIdx ? Array.from(existingIdx.array) : null
      child.userData.origIndexSaved = true
    }

    if (!isAkrapovicExhaust) {
      geo.setIndex(child.userData.origIndex || null)
      return
    }

    toSceneLocal.multiplyMatrices(invSceneWorld, child.matrixWorld)
    const origIdx = child.userData.origIndex
    const triCount = origIdx ? Math.floor(origIdx.length / 3) : Math.floor(pos.count / 3)
    const kept = []
    let removedAny = false

    for (let t = 0; t < triCount; t++) {
      const i0 = origIdx ? origIdx[t * 3] : t * 3
      const i1 = origIdx ? origIdx[t * 3 + 1] : t * 3 + 1
      const i2 = origIdx ? origIdx[t * 3 + 2] : t * 3 + 2

      v0.fromBufferAttribute(pos, i0).applyMatrix4(toSceneLocal)
      v1.fromBufferAttribute(pos, i1).applyMatrix4(toSceneLocal)
      v2.fromBufferAttribute(pos, i2).applyMatrix4(toSceneLocal)

      const cx = (v0.x + v1.x + v2.x) / 3
      const cy = (v0.y + v1.y + v2.y) / 3
      const cz = (v0.z + v1.z + v2.z) / 3

      if (Math.abs(cx) < 0.21 && cy > 0.35 && cy < 0.52 && cz > 2.06) {
        removedAny = true
        continue
      }
      kept.push(i0, i1, i2)
    }

    if (removedAny) {
      geo.setIndex(kept)
    }
  })
}

function mountFerrariCustomParts(clonedScene, opts) {
  const modelScale = clonedScene.userData?.modelScale || 1
  const dropLocal = Math.max(0, Math.min(0.045, Math.abs(opts.rideHeightMm || 0) * 0.001)) / modelScale
  const spacerLocal = Math.max(0, Math.min(0.03, (opts.wheelOffsetMm || 0) * 0.0012)) / modelScale

  hideFerrariOemExhaustTips(clonedScene, opts.isAkrapovicExhaust)

  const customGroup = new THREE.Group()
  customGroup.name = 'VirtualTune_Custom_Parts'
  clonedScene.add(customGroup)

  // Toggle OEM rim spokes visibility when swapping wheels
  clonedScene.traverse((child) => {
    const name = (child.name || '').toLowerCase()
    if (name.startsWith('rim_') || name === 'wheel' || name === 'centre' || name === 'nuts') {
      child.visible = !opts.isAftermarketWheel
    }
  })

  FERRARI_WHEEL_GROUPS.forEach((groupName) => {
    const groupObj = clonedScene.getObjectByName(groupName)
    if (!groupObj) return
    groupObj.traverse((child) => {
      if (child === groupObj) return
      const name = (child.name || '').toLowerCase()
      const isTire = name.includes('tire') || name.includes('tyre')
      const isBrake = name.includes('brake') || name.includes('caliper') || name.includes('disc')
      if (isBrake) {
        child.visible = !opts.isBremboBrakes
      } else if (!isTire) {
        child.visible = !opts.isAftermarketWheel
      }
    })
  })

  // ── A. Wheels: WORK VS-XX 19", BBS LM / FI-R & Volk Racing TE37 Ultra ───
  if (opts.isAftermarketWheel) {
    FERRARI_WHEEL_MOUNTS.forEach((mount) => {
      const adjustedMount = {
        ...mount,
        pos: [
          mount.pos[0] + Math.sign(mount.pos[0]) * spacerLocal,
          mount.pos[1] + dropLocal,
          mount.pos[2],
        ],
      }
      if (opts.isTe37) {
        const te37Group = createTe37WheelMountGroup(adjustedMount, 1.0, opts.finishPreset, opts.detailsColor)
        if (te37Group) customGroup.add(te37Group)
      } else if (opts.isBbsLm && opts.bbsLmGLB?.scene) {
        const bbsGroup = createBbsLmWheelMountGroup(opts.bbsLmGLB, adjustedMount, opts.finishPreset, opts.detailsColor, 1.0)
        if (bbsGroup) customGroup.add(bbsGroup)
      } else if (opts.workVsxxGLB?.scene) {
        const wheelClone = opts.workVsxxGLB.scene.clone(true)
        configureAftermarketWheelClone(wheelClone, adjustedMount, 1.15, opts.finishPreset, opts.isBbsStyle, opts.detailsColor)
        customGroup.add(wheelClone)
      }
    })
  }

  // ── B. Rear Spoilers: BCL Carbon GT Wing & GT3 Swan-Neck Carbon Wing ───
  if (opts.isBCLWing) {
    const wingMount = createBclWingMountGroup(opts.bclWingGLB, {
      name: 'custom_spoiler_bcl_wing',
      scale: 0.22,
      position: [0, 0.915, 1.25],
      rotY: Math.PI,
      carbonMaterial: opts.carbonMaterial,
    })
    if (wingMount) customGroup.add(wingMount)
  } else if (opts.isGT3Wing && opts.gt3WingFBX) {
    const gt3WingMount = createGt3WingMountGroup(opts.gt3WingFBX)
    if (gt3WingMount) customGroup.add(gt3WingMount)
  }

  // ── C. Exterior Body & Aero Package (plastic_gray splitter/skirts/diffuser) ──
  clonedScene.traverse((child) => {
    if (!child.isMesh) return
    const nodeName = (child.name || '').toLowerCase()
    const matName = (child.material?.name || '').toLowerCase()
    const isInteriorNode =
      /interior|seat|cockpit|cabin|leather|salon|steering|carbon_fibre_trim|carbon fibre/i.test(nodeName) ||
      /interior|seat|cockpit|cabin|leather|salon|steering/i.test(matName)
    if (isInteriorNode) return

    const isAeroComponent =
      nodeName === 'plastic_gray' ||
      matName === 'plastic_gray' ||
      /splitter|diffuser|skirt|canard|front_lip|chin_spoiler|aero_fin/i.test(nodeName) ||
      /splitter|diffuser|skirt|canard|aero/i.test(matName)

    if (isAeroComponent) {
      child.userData.origMaterial ??= child.material
      child.material = opts.isCarbonAero ? opts.carbonMaterial : child.userData.origMaterial
    }
  })

  // ── D. Brakes: Brembo 6-Piston BBK (or OEM compact caliper tinting) ────
  if (opts.bremboGLB?.scene) {
    const discPreset = BRAKE_DISC_PRESETS[opts.brakeDiscStyle] || BRAKE_DISC_PRESETS['OEM']
    const rotorBoost = discPreset.scaleBoost || 1
    FERRARI_BRAKE_MOUNTS.forEach((mount) => {
      const brakeClone = opts.bremboGLB.scene.clone(true)
      brakeClone.name = `custom_brembo_${mount.name}`
      const effectiveScale = opts.isBremboBrakes ? mount.scale : mount.scale * 0.86
      brakeClone.position.set(
        mount.pos[0] + Math.sign(mount.pos[0]) * spacerLocal * 0.25,
        mount.pos[1] + dropLocal,
        mount.pos[2]
      )
      brakeClone.rotation.set(0, mount.rotY, 0)
      brakeClone.scale.set(effectiveScale, effectiveScale, effectiveScale)
      brakeClone.traverse((c) => {
        if (!c.isMesh) return
        const cName = (c.name || '').toLowerCase()
        if (cName.includes('rotor')) {
          if (!opts.isBremboBrakes) {
            c.visible = false
            return
          }
          c.material = opts.rotorMaterial
          c.scale.set(rotorBoost, rotorBoost, 1)
        } else {
          c.material = opts.caliperMaterial
        }
        c.castShadow = true
        c.receiveShadow = true
      })
      customGroup.add(brakeClone)
    })
  }

  // ── E. Exhaust: Akrapovič Evolution Line Titanium Exhaust Tips ─────────
  if (opts.isAkrapovicExhaust && opts.exhaustGLB?.scene) {
    const exhaustClone = opts.exhaustGLB.scene.clone(true)
    exhaustClone.name = 'custom_akrapovic_exhaust'
    exhaustClone.position.set(0, 0.428, 2.215)
    exhaustClone.rotation.set(0, 0, 0)
    exhaustClone.scale.set(1.0, 1.0, 1.0)
    exhaustClone.traverse((c) => {
      if (!c.isMesh) return
      c.castShadow = true
      c.receiveShadow = true
    })
    customGroup.add(exhaustClone)
  }
}

function mountF30CustomParts(clonedScene, worldGroup, opts) {
  const dropMeters = Math.max(0, Math.min(0.045, Math.abs(opts.rideHeightMm) * 0.001))
  const spacerMeters = Math.max(0, Math.min(0.03, (opts.wheelOffsetMm || 0) * 0.0012))

  clonedScene.traverse((child) => {
    if (!child.isMesh) return
    if (child.userData.f30WheelRole === 'oemRim') {
      child.visible = !opts.isAftermarketWheel
    }
    if (child.userData.f30MirrorCap) {
      child.material = opts.isCarbonAero ? opts.carbonMaterial : opts.bodyMaterial
    }
  })

  if (opts.isAftermarketWheel) {
    F30_WHEEL_MOUNTS.forEach((mount) => {
      const adjustedMount = {
        ...mount,
        pos: [mount.pos[0] + Math.sign(mount.pos[0]) * spacerMeters, mount.pos[1], mount.pos[2]],
      }
      if (opts.isTe37) {
        const te37Group = createTe37WheelMountGroup(adjustedMount, 0.835, opts.finishPreset, opts.detailsColor)
        if (te37Group) worldGroup.add(te37Group)
      } else if (opts.isBbsLm && opts.bbsLmGLB?.scene) {
        const bbsGroup = createBbsLmWheelMountGroup(opts.bbsLmGLB, adjustedMount, opts.finishPreset, opts.detailsColor, 0.835)
        if (bbsGroup) worldGroup.add(bbsGroup)
      } else if (opts.workVsxxGLB?.scene) {
        const wheelClone = opts.workVsxxGLB.scene.clone(true)
        configureAftermarketWheelClone(wheelClone, adjustedMount, 0.96, opts.finishPreset, opts.isBbsStyle, opts.detailsColor)
        worldGroup.add(wheelClone)
      }
    })
  }

  const chassisCustomGroup = new THREE.Group()
  chassisCustomGroup.position.set(0, -dropMeters, 0)
  worldGroup.add(chassisCustomGroup)

  if (opts.isCarbonAero) {
    chassisCustomGroup.add(createF30CarbonAeroGroup(opts.carbonMaterial))
  }
  if (opts.isDucktailSpoiler) {
    chassisCustomGroup.add(createCarbonDucktailMesh(opts.carbonMaterial))
  } else if (opts.isBCLWing) {
    const wingMount = createBclWingMountGroup(opts.bclWingGLB, {
      name: 'custom_f30_bcl_wing',
      scale: 0.19,
      position: [0, 0.835, -1.62],
      carbonMaterial: opts.carbonMaterial,
    })
    if (wingMount) chassisCustomGroup.add(wingMount)
  }
}

const LICENSE_PLATE_REGEX = /license|registar|numberplate|number_plate|license_plate|targa|matricula/i
const LICENSE_NODE_REGEX = /license|registar|numberplate|number_plate|license_plate|targa|matricula|chamferbox01|chamferbox04|plane\.005|plane\.006/i
const INTERIOR_NODE_REGEX = /interior|seat|cockpit|cabin|leather|salon|chair|wheel_int|interier/i
const INTERIOR_MAT_REGEX = /interior|seat|cockpit|cabin|leather|salon|interier/i
const AFTERMARKET_WHEEL_SKUS = new Set([
  'work-vsxx-19', 'WORK-VSXX-19-F458', 'BBS-CHR-F30-5X120', 'BBS-FIR-992-TITAN', 'RAYS-TE37-ULTRA-20',
])

function resolveModelBrandFlags(modelPath, modelId) {
  const isBmwF30 = modelPath.includes('bmw_f30') || modelId === 'bmw-320i-f30'
  return {
    isFerrari: modelPath.includes('ferrari'),
    isLambo: modelPath.includes('lamborghini'),
    isPorsche: modelPath.includes('porsche'),
    isMcLaren: modelPath.includes('mclaren'),
    isBmwF30,
    isBMW: !isBmwF30 && modelPath.includes('bmw'),
    isNissan: modelPath.includes('nissan'),
  }
}

function classifyGenericMeshMaterial(child, nodeName, matName, flags, mats, platesToRemove) {
  if (LICENSE_MAT_OR_NODE(matName, nodeName)) {
    platesToRemove.push(child)
    return
  }
  if (INTERIOR_NODE_REGEX.test(nodeName) || INTERIOR_MAT_REGEX.test(matName)) {
    child.material = mats.interiorMaterial
    return
  }
  applyGenericBrandMaterial(child, nodeName, matName, flags, mats)
}

function LICENSE_MAT_OR_NODE(matName, nodeName) {
  return LICENSE_PLATE_REGEX.test(matName) || LICENSE_NODE_REGEX.test(nodeName)
}

function setupClonedVehicleScene(clonedScene, modelPath, modelId, mats) {
  const flags = resolveModelBrandFlags(modelPath, modelId)
  const platesToRemove = []
  const f30Aux = flags.isBmwF30 ? createF30AuxiliaryMaterials() : null
  const f30Sets = flags.isBmwF30 ? collectF30WheelAndFarbeSets(clonedScene) : null

  clonedScene.traverse((child) => {
    if (!child.isMesh) return
    child.castShadow = true
    child.receiveShadow = true
    const matName = child.material ? (child.material.name || '').toLowerCase() : ''
    const nodeName = (child.name || '').toLowerCase()

    if (flags.isFerrari) applyFerrariMeshMaterial(child, nodeName, mats)
    else if (flags.isBmwF30) applyF30MeshMaterial(child, matName, f30Sets, mats, f30Aux, platesToRemove)
    else classifyGenericMeshMaterial(child, nodeName, matName, flags, mats, platesToRemove)
  })

  stripRemovedLicensePlates(platesToRemove)
  const baseY = orientNormalizeAndGroundScene(clonedScene, flags)

  if (flags.isBmwF30) {
    clonedScene.updateMatrixWorld(true)
    clonedScene.traverse((child) => {
      if (child.isMesh && child.visible && (child.material === mats.bodyMaterial || child.userData.f30MirrorCap)) {
        normalizeF30PanelOrientation(child)
      }
    })
  }
  return baseY
}

function applyVehicleLightsEmissive(clonedScene, lightsOn) {
  clonedScene.traverse((child) => {
    if (!child.isMesh || !child.material || !child.userData.lightRole) return
    if (child.userData.lightRole === 'front') {
      child.material.emissive.set('#e0f2fe')
      child.material.emissiveIntensity = lightsOn ? 2.5 : 0.0
      child.material.needsUpdate = true
    } else if (child.userData.lightRole === 'led') {
      child.material.emissive.set('#fef08a')
      child.material.emissiveIntensity = lightsOn ? 2.1 : 0.0
      child.material.needsUpdate = true
    } else if (child.userData.lightRole === 'rear') {
      if (child.userData.ferrariWheelRotor) return
      child.material.color.set(lightsOn ? '#dc2626' : '#6b1414')
      child.material.emissive.set('#ef4444')
      child.material.emissiveIntensity = lightsOn ? 1.6 : 0.0
      child.material.needsUpdate = true
    }
  })
}

function clearPreviousCustomParts(clonedScene, worldGroup) {
  const oldLocal = clonedScene.getObjectByName('VirtualTune_Custom_Parts')
  if (oldLocal) {
    clonedScene.remove(oldLocal)
    disposeThreeGroup(oldLocal)
  }
  if (!worldGroup) return
  while (worldGroup.children.length > 0) {
    const c = worldGroup.children[0]
    worldGroup.remove(c)
    disposeThreeGroup(c)
  }
}

function isCustomWheelSelected(selectedWheel, selectedWheelStr) {
  if (!selectedWheel) return false
  if (AFTERMARKET_WHEEL_SKUS.has(selectedWheelStr)) return true
  if ((selectedWheel?.assetUrl || '').includes('work-vs-xx') || (selectedWheel?.assetUrl || '').includes('bbs-lm')) return true
  return typeof selectedWheel === 'string' && /work|vsxx|vs-xx|bbs|te37|rays/i.test(selectedWheel)
}

function updateVehicleAftermarketParts({
  clonedScene, worldGroup, modelPath, modelId, selectedWheel, wheelFinish,
  selectedBodykit, selectedSpoiler, selectedParts, workVsxxGLB, bbsLmGLB, bclWingGLB,
  gt3WingFBX, bremboGLB, exhaustGLB, carbonMaterial, bodyMaterial, caliperMaterial,
  rotorMaterial, brakeDiscStyle, detailsColor, rideHeightMm, wheelOffsetMm,
}) {
  const isFerrariCar = (modelPath || '').includes('ferrari')
  const isBmwF30 = (modelPath || '').includes('bmw_f30') || modelId === 'bmw-320i-f30'
  clearPreviousCustomParts(clonedScene, worldGroup)
  if (!isFerrariCar && !isBmwF30) return

  const finishPreset = resolveWheelFinishPreset(wheelFinish, detailsColor)
  const selectedWheelStr = typeof selectedWheel === 'string' ? selectedWheel : selectedWheel?.sku || ''
  const selectedWheelLower = selectedWheelStr.toLowerCase()
  const isTe37 = Boolean(selectedWheel && /te37|rays/i.test(selectedWheelStr))
  const isBbsLm = Boolean(
    selectedWheel &&
    !isTe37 &&
    (selectedWheelStr === 'BBS-FIR-992-TITAN' || selectedWheelStr === 'BBS-CHR-F30-5X120' || selectedWheelStr === 'wheel-bbs-lm-20' || selectedWheelLower.includes('bbs') || selectedWheelLower.includes('fir'))
  )
  const selectedSpoilerStr = typeof selectedSpoiler === 'string' ? selectedSpoiler : selectedSpoiler?.sku || ''
  const selectedSpoilerLower = selectedSpoilerStr.toLowerCase()
  const isDucktailSpoiler = Boolean(selectedSpoiler && /ducktail|mp-ducktail/i.test(selectedSpoilerStr))
  const isGT3Wing = Boolean(
    selectedSpoiler &&
    (selectedSpoilerStr === 'VOR-CF-AERO-992' || selectedSpoilerStr === 'gt3-carbon-aero-wing' ||
      /gt3|vorsteiner|vor-cf-aero/i.test(selectedSpoilerLower))
  )

  const partsList = Array.isArray(selectedParts) ? selectedParts : []
  const isBremboBrakes = partsList.some(p =>
    p?.sku === 'BRM-1N1.9042A2' || /brembo/i.test(p?.name || p?.partName || '') || /brake/i.test(p?.category || '')
  )
  const isAkrapovicExhaust = partsList.some(p =>
    p?.sku === 'AKR-EVO-TITAN-992' || /akrapov/i.test(p?.name || p?.partName || '') || /exhaust/i.test(p?.category || '')
  )

  const partOpts = {
    isAftermarketWheel: isCustomWheelSelected(selectedWheel, selectedWheelStr),
    isTe37,
    isBbsLm,
    isBbsStyle: Boolean(selectedWheel && /bbs/i.test(selectedWheelStr)),
    finishPreset,
    isCarbonAero: Boolean(selectedBodykit),
    isDucktailSpoiler,
    isGT3Wing,
    isBCLWing: Boolean(selectedSpoiler) && !isDucktailSpoiler && !isGT3Wing,
    isBremboBrakes,
    isAkrapovicExhaust,
    workVsxxGLB,
    bbsLmGLB,
    bclWingGLB,
    gt3WingFBX,
    bremboGLB,
    exhaustGLB,
    carbonMaterial,
    bodyMaterial,
    caliperMaterial,
    rotorMaterial,
    brakeDiscStyle,
    detailsColor,
    rideHeightMm,
    wheelOffsetMm,
  }

  if (isFerrariCar) mountFerrariCustomParts(clonedScene, partOpts)
  else if (isBmwF30 && worldGroup) mountF30CustomParts(clonedScene, worldGroup, partOpts)
}

// ─── Universal Vehicle 3D Model Component ─────────────────────────────────────
export function VehicleModel3D({
  modelPath = '/models/ferrari.glb',
  modelId = 'ferrari-458',
  bodyColor = '#CC0000',
  bodyFinish = 'Metallic',
  detailsColor = '#CCCCCC',
  glassColor = '#C8D8F0',
  interiorColor = '#1A1A1A',
  caliperColor = '#DC2626',
  brakeDiscStyle = 'OEM',
  rideHeightMm = 0,
  wheelOffsetMm = 0,
  lightsOn = false,
  selectedWheel = null,
  wheelFinish = 'ARGENTO_SILVER',
  selectedBodykit = null,
  selectedSpoiler = null,
  selectedParts = [],
  autoRotate = false,
  autoRotateSpeed = 0.4,
}) {
  const { scene } = useGLTF(modelPath || CAR_MODEL_FILES['ferrari-458'], DRACO_PATH)
  const workVsxxGLB = useGLTF(PART_MODEL_FILES['wheel-work-vsxx-19'])
  const bbsLmGLB    = useGLTF(PART_MODEL_FILES['wheel-bbs-lm-20'])
  const bclWingGLB  = useGLTF(PART_MODEL_FILES['spoiler-bcl-wing'])
  const gt3WingFBX  = useFBX(PART_MODEL_FILES['spoiler-gt3-wing'])
  const bremboGLB   = useGLTF(PART_MODEL_FILES['brakes-brembo-gt'])
  const exhaustGLB  = useGLTF(PART_MODEL_FILES['exhaust-akrapovic'])
  const groupRef = useRef()
  const worldCustomRef = useRef()
  const basePositionYRef = useRef(0)

  // Clone scene deep so each model instance is isolated from the global cache
  const clonedScene = useMemo(() => scene.clone(true), [scene])

  // Studio-grade PBR Car Paint Material
  const bodyMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    name: 'custom_body_paint',
    color: new THREE.Color(bodyColor),
    metalness: 0.85,
    roughness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  }), [])

  // Wheel Rims & Metal Trim Material
  const detailsMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    name: 'custom_rim_details',
    color: new THREE.Color(detailsColor || '#CCCCCC'),
    metalness: 0.72,
    roughness: 0.28,
    envMapIntensity: 1.15,
    side: THREE.DoubleSide,
  }), [])

  // Realistic Automotive Glass Material (tinted, transparent, anti-blowout)
  const glassMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    name: 'custom_automotive_glass',
    color: new THREE.Color(glassColor || '#141c24'),
    metalness: 0.1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
  }), [])

  // Luxury Cockpit & Interior Leather Material
  const interiorMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    name: 'custom_interior_leather',
    color: new THREE.Color(interiorColor || '#1A1A1A'),
    roughness: 0.7,
    metalness: 0.1,
    side: THREE.DoubleSide,
  }), [])

  // Brake Caliper Material (Brembo / M-Performance Racing Finish)
  const caliperMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    name: 'custom_brake_caliper',
    color: new THREE.Color(caliperColor || '#DC2626'),
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  }), [])

  // Brake Rotor / Disc Material
  const rotorMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    name: 'custom_brake_rotor',
    color: new THREE.Color('#9ca3af'),
    metalness: 0.88,
    roughness: 0.30,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
  }), [])

  // Carbon Fiber Aero Material (Procedural 2x2 weave + balanced composite reflectance)
  const carbonTexture = useMemo(() => createCarbonWeaveTexture(), [])
  const carbonMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    name: 'custom_carbon_fiber',
    color: new THREE.Color('#111216'),
    map: carbonTexture || null,
    bumpMap: carbonTexture || null,
    bumpScale: 0.004,
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  }), [carbonTexture])

  // Reactively update body color & finish (Metallic / Solid / Pearl / Satin / Matte)
  useEffect(() => {
    const preset = BODY_FINISH_PRESETS[bodyFinish] || BODY_FINISH_PRESETS['Metallic']
    const colorObj = new THREE.Color(bodyColor)
    const hsl = { h: 0, s: 0, l: 0 }
    colorObj.getHSL(hsl)

    // Adaptive luminance scaling: dark paints (black, navy, deep charcoal)
    // otherwise blow out into stark white/black specular blocks under studio HDRI.
    const darkFactor = hsl.l < 0.35 ? Math.max(0, Math.min(1, (0.35 - hsl.l) / 0.35)) : 0
    const isMatteOrSatin = bodyFinish === 'Matte' || bodyFinish === 'Satin'

    const adjustedMetalness = isMatteOrSatin
      ? preset.metalness * (1 - 0.35 * darkFactor)
      : preset.metalness * (1 - 0.75 * darkFactor)
    const adjustedEnvMap = preset.envMapIntensity * (1 - 0.42 * darkFactor)
    const adjustedRoughness = Math.min(0.85, preset.roughness + (isMatteOrSatin ? 0.04 : 0.12) * darkFactor)
    const adjustedClearcoatRoughness = Math.min(
      0.85,
      preset.clearcoatRoughness + (isMatteOrSatin ? 0.04 : 0.07) * darkFactor,
    )

    bodyMaterial.color.copy(colorObj)
    bodyMaterial.metalness = adjustedMetalness
    bodyMaterial.roughness = adjustedRoughness
    bodyMaterial.clearcoat = preset.clearcoat
    bodyMaterial.clearcoatRoughness = adjustedClearcoatRoughness
    bodyMaterial.iridescence = preset.iridescence
    bodyMaterial.iridescenceIOR = 1.45
    bodyMaterial.envMapIntensity = adjustedEnvMap
    bodyMaterial.needsUpdate = true
  }, [bodyColor, bodyFinish, bodyMaterial])

  useEffect(() => {
    const finishPreset = resolveWheelFinishPreset(wheelFinish, detailsColor)
    detailsMaterial.color.set(detailsColor || finishPreset.hex)
    detailsMaterial.metalness = finishPreset.metalness ?? 0.72
    detailsMaterial.roughness = finishPreset.roughness ?? 0.28
    detailsMaterial.needsUpdate = true
  }, [detailsColor, wheelFinish, detailsMaterial])

  useEffect(() => {
    glassMaterial.color.set(glassColor || '#141c24')
    const isDarkTint = glassColor === '#0a0d12' || glassColor === '#1A1A1A'
    glassMaterial.opacity = isDarkTint ? 0.78 : 0.42
    glassMaterial.needsUpdate = true
  }, [glassColor, glassMaterial])

  useEffect(() => {
    interiorMaterial.color.set(interiorColor || '#1A1A1A')
    interiorMaterial.needsUpdate = true
  }, [interiorColor, interiorMaterial])

  useEffect(() => {
    caliperMaterial.color.set(caliperColor || '#DC2626')
    caliperMaterial.needsUpdate = true
  }, [caliperColor, caliperMaterial])

  useEffect(() => {
    const preset = BRAKE_DISC_PRESETS[brakeDiscStyle] || BRAKE_DISC_PRESETS['OEM']
    rotorMaterial.color.set(preset.color)
    rotorMaterial.metalness = preset.metalness
    rotorMaterial.roughness = preset.roughness
    rotorMaterial.needsUpdate = true
  }, [brakeDiscStyle, rotorMaterial])

  // Setup scene: remove license plates, apply materials, auto-orient and scale
  useEffect(() => {
    if (!clonedScene) return
    const mats = { bodyMaterial, detailsMaterial, glassMaterial, interiorMaterial, caliperMaterial, rotorMaterial }
    basePositionYRef.current = setupClonedVehicleScene(clonedScene, modelPath, modelId, mats)
  }, [clonedScene, modelPath, modelId, bodyMaterial, detailsMaterial, glassMaterial, interiorMaterial, caliperMaterial, rotorMaterial])

  // ── Headlights / Taillights Emissive Toggle (Ferrari 458 & BMW F30) ────────
  useEffect(() => {
    if (!clonedScene) return
    applyVehicleLightsEmissive(clonedScene, lightsOn)
  }, [clonedScene, lightsOn])

  // ── Stance (Ride Height Drop & Wheel Spacer Offset) + Brake Disc Scale ─────
  useEffect(() => {
    if (!clonedScene) return
    const isFerrariCar = modelPath.includes('ferrari')
    const isBmwF30 = modelPath.includes('bmw_f30') || modelId === 'bmw-320i-f30'
    const dropMeters = Math.max(0, Math.min(0.045, Math.abs(rideHeightMm) * 0.001))
    clonedScene.position.y = basePositionYRef.current - dropMeters

    if (isFerrariCar) {
      applyFerrariStanceAndRotors(clonedScene, rideHeightMm, wheelOffsetMm, brakeDiscStyle)
    } else if (isBmwF30) {
      applyF30StanceAndRotors(clonedScene, rideHeightMm, wheelOffsetMm, brakeDiscStyle)
    }
  }, [clonedScene, modelPath, modelId, rideHeightMm, wheelOffsetMm, brakeDiscStyle])

  // ── Physical Aftermarket Parts Swapping Engine (Ferrari 458 & BMW 320i F30) ──
  useEffect(() => {
    if (!clonedScene) return
    const worldGroup = worldCustomRef.current
    updateVehicleAftermarketParts({
      clonedScene,
      worldGroup,
      modelPath,
      modelId,
      selectedWheel,
      wheelFinish,
      selectedBodykit,
      selectedSpoiler,
      selectedParts,
      workVsxxGLB,
      bbsLmGLB,
      bclWingGLB,
      gt3WingFBX,
      bremboGLB,
      exhaustGLB,
      carbonMaterial,
      bodyMaterial,
      caliperMaterial,
      rotorMaterial,
      brakeDiscStyle,
      detailsColor,
      rideHeightMm,
      wheelOffsetMm,
    })
    return () => clearPreviousCustomParts(clonedScene, worldGroup)
  }, [
    clonedScene,
    modelPath,
    modelId,
    selectedWheel,
    wheelFinish,
    selectedBodykit,
    selectedSpoiler,
    selectedParts,
    brakeDiscStyle,
    rideHeightMm,
    wheelOffsetMm,
    workVsxxGLB,
    bbsLmGLB,
    bclWingGLB,
    gt3WingFBX,
    bremboGLB,
    exhaustGLB,
    carbonMaterial,
    bodyMaterial,
    caliperMaterial,
    rotorMaterial,
    detailsColor,
  ])

  // Turntable Auto-Rotate
  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * autoRotateSpeed
    }
  })

  // Baked AO shadow plane for Ferrari
  const isFerrari = (modelPath || '').includes('ferrari')
  const aoTexture = useMemo(() => {
    if (!isFerrari) return null
    const loader = new THREE.TextureLoader()
    return loader.load(FERRARI_AO)
  }, [isFerrari])

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
      <group ref={worldCustomRef} />

      {/* Subtle Headlight & Taillight Illumination Rig when Lights On (kept tightly localized near housings) */}
      {lightsOn && (
        <>
          <pointLight position={[-0.62, 0.72, 2.38]} intensity={0.45} distance={3.2} decay={2} color="#dbeafe" />
          <pointLight position={[0.62, 0.72, 2.38]} intensity={0.45} distance={3.2} decay={2} color="#dbeafe" />
          <pointLight position={[-0.58, 0.86, -2.28]} intensity={0.32} distance={1.15} decay={2} color="#ef4444" />
          <pointLight position={[0.58, 0.86, -2.28]} intensity={0.32} distance={1.15} decay={2} color="#ef4444" />
        </>
      )}

      {isFerrari && aoTexture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} renderOrder={2}>
          <planeGeometry args={[0.655 * 4, 1.3 * 4]} />
          <meshBasicMaterial
            map={aoTexture}
            blending={THREE.MultiplyBlending}
            toneMapped={false}
            transparent={true}
          />
        </mesh>
      )}
    </group>
  )
}

// Alias for backwards compatibility
export const FerrariModel = VehicleModel3D

// ─── Self-Hosted Procedural Studio Reflection Environment (Zero External Network) ─
export function StudioEnvironment({ theme = 'DARK_SHOWROOM' }) {
  const isLight = theme === 'DAYLIGHT_STUDIO'
  const isWarm = theme === 'SUNSET_LOFT'

  return (
    <Environment key={theme} resolution={256} frames={1}>
      <group rotation={[-Math.PI / 3, 0, 1]}>
        {/* Overhead Softbox Strip (strong overhead paint reflection even in Dark Studios) */}
        <Lightformer
          form="rect"
          intensity={isLight ? 1.8 : 2.2}
          color="#ffffff"
          scale={[11, 4.5, 1]}
          position={[0, 6, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Front & Rear Overhead Gantry Softboxes to sculpt hood & rear decklid */}
        <Lightformer
          form="rect"
          intensity={isLight ? 1.2 : 1.6}
          color="#f8fafc"
          scale={[8, 2.4, 1]}
          position={[0, 5.5, 4.2]}
          target={[0, 0.4, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 1.1 : 1.5}
          color="#f8fafc"
          scale={[8, 2.4, 1]}
          position={[0, 5.5, -4.2]}
          target={[0, 0.4, 0]}
        />
        {/* Side Horizon Key Softbox */}
        <Lightformer
          form="rect"
          intensity={isLight ? 1.5 : 1.8}
          color={isWarm ? '#fed7aa' : '#e0f2fe'}
          scale={[16, 3.6, 1]}
          position={[8, 1.9, 2]}
          target={[0, 0.35, 0]}
        />
        {/* Opposite Fill Rim */}
        <Lightformer
          form="rect"
          intensity={isLight ? 1.4 : 1.6}
          color={isWarm ? '#fde68a' : '#dbeafe'}
          scale={[16, 3.6, 1]}
          position={[-8, 1.9, -2]}
          target={[0, 0.35, 0]}
        />
        {/* Overhead Rim Ring (separates dark car silhouettes from dark wall) */}
        <Lightformer
          form="ring"
          intensity={isLight ? 1.0 : 1.4}
          color={isWarm ? '#fde68a' : '#ffffff'}
          scale={11}
          position={[0, 7, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Ground bounce (keeps lower aero splitters, tires & rims well lit) */}
        <Lightformer
          form="rect"
          intensity={isLight ? 0.55 : 0.7}
          color={isLight ? '#cbd5e1' : '#475569'}
          scale={[18, 18, 1]}
          position={[0, -3, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </group>
    </Environment>
  )
}

// ─── Smooth Camera Transition Rig (Yields Immediately on User Drag or Auto-Rotate) ──
export function SmoothCameraRig({
  targetPos,
  targetLookAt = [0, 0.45, 0],
  animTick = 0,
  orbitRef,
  autoRotate = false,
  onManualInteraction,
}) {
  const { camera, controls: defaultControls } = useThree()
  const activeRef = useRef(false)
  const animStartRef = useRef(0)
  const goalPos = useMemo(() => new THREE.Vector3(), [])
  const goalLook = useMemo(() => new THREE.Vector3(), [])
  const activeControls = defaultControls || orbitRef?.current

  useEffect(() => {
    if (!animTick || !targetPos || autoRotate) {
      activeRef.current = false
      return
    }
    goalPos.set(targetPos[0], targetPos[1], targetPos[2])
    goalLook.set(targetLookAt[0], targetLookAt[1], targetLookAt[2])
    activeRef.current = true
    animStartRef.current = performance.now()
  }, [animTick, targetPos, targetLookAt, autoRotate, goalPos, goalLook])

  useEffect(() => {
    const controls = activeControls
    if (!controls) return
    const stopAnim = () => {
      activeRef.current = false
      onManualInteraction?.()
    }
    controls.addEventListener('start', stopAnim)
    return () => {
      controls.removeEventListener('start', stopAnim)
    }
  }, [activeControls, onManualInteraction])

  useFrame((_, delta) => {
    const controls = activeControls || orbitRef?.current
    if (!controls) return
    if (autoRotate) {
      activeRef.current = false
      return
    }
    if (!activeRef.current) return

    const elapsed = performance.now() - animStartRef.current
    if (elapsed > 1400) {
      activeRef.current = false
      return
    }

    const alpha = 1 - Math.exp(-delta * 6.5)
    camera.position.lerp(goalPos, alpha)
    controls.target.lerp(goalLook, alpha)
    controls.update()

    if (camera.position.distanceTo(goalPos) < 0.03 && controls.target.distanceTo(goalLook) < 0.02) {
      camera.position.copy(goalPos)
      controls.target.copy(goalLook)
      controls.update()
      activeRef.current = false
    }
  })

  return null
}

// ─── Showroom Floor ──────────────────────────────────────────────────────────
export function ShowroomFloor({ theme = 'DAYLIGHT_STUDIO' }) {
  const cfg = STUDIO_THEMES[theme] || STUDIO_THEMES.DAYLIGHT_STUDIO
  return (
    <ContactShadows
      position={[0, -0.002, 0]}
      opacity={cfg.isLight ? 0.86 : 0.88}
      scale={8.8}
      blur={1.45}
      far={2.4}
      resolution={512}
      color={cfg.isLight ? '#090d16' : '#03050a'}
    />
  )
}

// ─── Studio Lighting Rig ─────────────────────────────────────────────────────
export function StudioLights({ theme = 'DAYLIGHT_STUDIO' }) {
  const cfg = STUDIO_THEMES[theme] || STUDIO_THEMES.DAYLIGHT_STUDIO
  return (
    <>
      <ambientLight intensity={cfg.ambientIntensity} color="#ffffff" />
      <hemisphereLight
        args={[cfg.isLight ? '#ffffff' : '#f1f5f9', cfg.isLight ? '#cbd5e1' : '#334155', cfg.isLight ? 0.45 : 0.92]}
      />
      {/* Hero Front-3/4 Key Spotlight */}
      <spotLight
        position={[5.2, 8.2, 6.2]}
        angle={0.42}
        penumbra={0.65}
        intensity={cfg.isLight ? 2.2 : 3.0}
        color="#ffffff"
        castShadow={!cfg.isLight}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
      />
      {/* Opposite Side & Wheel Highlight Spot */}
      <spotLight
        position={[-5.6, 5.5, 4.8]}
        angle={0.48}
        penumbra={0.75}
        intensity={cfg.isLight ? 1.4 : 2.2}
        color={cfg.isLight ? cfg.accentLight : '#f8fafc'}
      />
      {/* Rear 3/4 Rim Kicker Spot */}
      <spotLight
        position={[-4.5, 6.8, -6.2]}
        angle={0.45}
        penumbra={0.7}
        intensity={cfg.isLight ? 1.3 : 2.4}
        color={cfg.accentLight}
      />
      {/* Top Overhead Showcase Fill */}
      <spotLight
        position={[0, 10, 0]}
        angle={0.65}
        penumbra={1}
        intensity={cfg.isLight ? 1.5 : 1.8}
        color="#ffffff"
      />
      {!cfg.isLight && (
        <>
          {/* Front-Low Grill/Splitter Fill & Rear Diffuser Kicker */}
          <pointLight position={[2.8, 1.2, 4.4]} intensity={1.1} distance={9} decay={2} color="#ffffff" />
          <pointLight position={[-2.6, 1.4, -4.4]} intensity={0.95} distance={9} decay={2} color={cfg.accentLight} />
          <pointLight position={[4.2, 0.9, 0.8]} intensity={0.85} distance={8} decay={2} color="#e2e8f0" />
        </>
      )}
    </>
  )
}

// ─── Grid Floor (Showroom floor grid) ─────────────────────────────────────────
export function AnimatedGrid({ theme = 'DAYLIGHT_STUDIO' }) {
  const cfg = STUDIO_THEMES[theme] || STUDIO_THEMES.DAYLIGHT_STUDIO
  if (!cfg.gridOpacity || cfg.gridOpacity <= 0) return null
  return (
    <gridHelper
      args={[20, 40, cfg.gridColor, cfg.gridColor]}
      position={[0, -0.004, 0]}
      material-opacity={cfg.gridOpacity}
      material-transparent={true}
      material-depthWrite={false}
    />
  )
}

// Wireframe loading placeholder during GLTF geometry hydration
export function CarLoadingFallback() {
  const meshRef = useRef()
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.getElapsedTime()
    }
  })
  return (
    <group>
      <mesh ref={meshRef} position={[0, 0.5, 0]}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#0213B2" wireframe />
      </mesh>
    </group>
  )
}

// Resilient 3D Canvas Error Boundary for graceful model loading error handling
export class ModelErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }
  componentDidCatch(error, info) {
    console.warn('3D Vehicle Model loading error caught gracefully:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return (
        <group position={[0, 0.5, 0]}>
          <mesh>
            <boxGeometry args={[2, 0.8, 4]} />
            <meshStandardMaterial color="#3B82F6" wireframe opacity={0.4} transparent />
          </mesh>
        </group>
      )
    }
    return this.props.children
  }
}
