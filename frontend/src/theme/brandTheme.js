/**
 * Centralized White-Label Brand Theme & WCAG Contrast Engine.
 * Single source of truth controlling all primary brand tokens (--vt-brand-*, --color-primary*)
 * across Navbar, Studio 3D, Quotations, Home, Catalog, and Workshop Profile.
 */

export const DEFAULT_BRAND_PRIMARY = '#0213B2'

export const BRAND_COLOR_PRESETS = [
  { hex: '#0213B2', label: 'Studio Cobalt (Default)' },
  { hex: '#2563EB', label: 'Precision Blue' },
  { hex: '#DC2626', label: 'Track Red' },
  { hex: '#EA580C', label: 'Apex Orange' },
  { hex: '#0F766E', label: 'Trackline Teal' },
  { hex: '#7C3AED', label: 'Carbon Violet' },
  { hex: '#1E293B', label: 'Obsidian Slate' },
]

function parseHexRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 2, g: 19, b: 178 }
  const clean = hex.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 2, g: 19, b: 178 }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)))
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase()
}

function mixHex(hexA, hexB, weightB) {
  const a = parseHexRgb(hexA)
  const b = parseHexRgb(hexB)
  const w = Math.max(0, Math.min(1, weightB))
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  )
}

function channelToLinear(c) {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function normalizeBrandHex(hex) {
  if (!hex || typeof hex !== 'string') return DEFAULT_BRAND_PRIMARY
  const trimmed = hex.trim().toUpperCase()
  return /^#[0-9A-F]{6}$/.test(trimmed) ? trimmed : DEFAULT_BRAND_PRIMARY
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = parseHexRgb(hex)
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  )
}

/**
 * Returns crisp dark or white foreground color for text placed over a filled brand background.
 */
export function getContrastTextColor(bgHex) {
  return getRelativeLuminance(bgHex) > 0.36 ? '#0F172A' : '#FFFFFF'
}

/**
 * Returns high-contrast text color when using the brand hue on light or dark card surfaces.
 */
export function getReadableBrandText(brandHex, isDarkSurface = false) {
  const hex = normalizeBrandHex(brandHex)
  const lum = getRelativeLuminance(hex)
  if (!isDarkSurface) {
    return lum > 0.38 ? '#0F172A' : hex
  }
  if (hex === DEFAULT_BRAND_PRIMARY) return '#60A5FA'
  return lum < 0.22 ? mixHex(hex, '#FFFFFF', 0.48) : hex
}

export function computeBrandPalette(primaryHex) {
  const primary = normalizeBrandHex(primaryHex)
  const { r, g, b } = parseHexRgb(primary)
  const lum = getRelativeLuminance(primary)
  const contrast = getContrastTextColor(primary)
  const isLightFill = contrast === '#0F172A'

  const isDefault = primary === DEFAULT_BRAND_PRIMARY
  const hover = isDefault
    ? '#0115BC'
    : isLightFill
    ? mixHex(primary, '#0F172A', 0.14)
    : mixHex(primary, '#FFFFFF', 0.12)
  const pressed = isDefault
    ? '#06169B'
    : mixHex(primary, '#0F172A', 0.22)

  return {
    primary,
    hover,
    pressed,
    contrast,
    textLight: isLightFill || lum > 0.38 ? '#0F172A' : primary,
    textDark: getReadableBrandText(primary, true),
    tint: `rgba(${r}, ${g}, ${b}, 0.12)`,
    tintStrong: `rgba(${r}, ${g}, ${b}, 0.22)`,
    border: `rgba(${r}, ${g}, ${b}, 0.35)`,
    glow: `rgba(${r}, ${g}, ${b}, 0.24)`,
    navActiveBg: isLightFill ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.18)',
    navSubBg: isLightFill ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.18)',
    navBorder: isLightFill ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.35)',
    navDivider: isLightFill ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.15)',
  }
}

export function applyBrandThemeToDocument(primaryHex) {
  if (typeof document === 'undefined') return null
  const palette = computeBrandPalette(primaryHex)
  const rootStyle = document.documentElement.style

  rootStyle.setProperty('--vt-brand-primary', palette.primary)
  rootStyle.setProperty('--vt-brand-hover', palette.hover)
  rootStyle.setProperty('--vt-brand-pressed', palette.pressed)
  rootStyle.setProperty('--vt-brand-contrast', palette.contrast)
  rootStyle.setProperty('--vt-brand-text-light', palette.textLight)
  rootStyle.setProperty('--vt-brand-text-dark', palette.textDark)
  rootStyle.setProperty('--vt-brand-tint', palette.tint)
  rootStyle.setProperty('--vt-brand-tint-strong', palette.tintStrong)
  rootStyle.setProperty('--vt-brand-border', palette.border)
  rootStyle.setProperty('--vt-brand-glow', palette.glow)
  rootStyle.setProperty('--vt-brand-nav-active', palette.navActiveBg)
  rootStyle.setProperty('--vt-brand-nav-subbg', palette.navSubBg)
  rootStyle.setProperty('--vt-brand-nav-border', palette.navBorder)
  rootStyle.setProperty('--vt-brand-nav-divider', palette.navDivider)

  // Keep legacy CSS custom property aliases synchronized
  rootStyle.setProperty('--color-primary', palette.primary)
  rootStyle.setProperty('--color-primary-hover', palette.hover)
  rootStyle.setProperty('--color-primary-pressed', palette.pressed)
  rootStyle.setProperty('--color-primary-foreground', palette.contrast)

  return palette
}
