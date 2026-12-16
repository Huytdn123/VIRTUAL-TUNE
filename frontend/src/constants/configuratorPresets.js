/**
 * ─── CONFIGURATOR COLOR & FINISH PRESETS ─────────────────────────────────────
 * Precision CAD Fitment & Automotive Customization Platform
 */

// Exterior colors: based on actual OEM paint catalogs
export const BODY_COLORS = [
  // Ferrari palette
  { hex: '#CC0000', name: 'Rosso Corsa', finish: 'Metallic' },
  { hex: '#1A1A1A', name: 'Nero Daytona', finish: 'Solid' },
  { hex: '#F5C400', name: 'Giallo Modena', finish: 'Metallic' },
  { hex: '#FAFAFA', name: 'Bianco Italia', finish: 'Pearl' },
  { hex: '#B87A2A', name: 'Bronzo Fiorano', finish: 'Metallic' },
  // Multi-brand palette
  { hex: '#FF6B00', name: 'McLaren Papaya Orange', finish: 'Metallic' },
  { hex: '#1B4D8E', name: 'Le Mans Blue', finish: 'Metallic' },
  { hex: '#2D5A27', name: 'British Racing Green', finish: 'Satin' },
  { hex: '#7A7A7A', name: 'Grigio Silverstone', finish: 'Metallic' },
  { hex: '#0A1A6E', name: 'Blu Tour de France', finish: 'Metallic' },
]

// Unified Wheel & Rim Finish Presets (single source of truth across Paint Studio, Wheel Selector & 3D Engine)
export const WHEEL_FINISH_PRESETS = {
  ARGENTO_SILVER:   { id: 'ARGENTO_SILVER',   hex: '#CCCCCC', name: 'Argento (Silver)',              metalness: 0.90, roughness: 0.22 },
  NERO_LUCIDO:      { id: 'NERO_LUCIDO',      hex: '#1A1A1A', name: 'Nero Lucido (Gloss Black)',     metalness: 0.85, roughness: 0.14 },
  ORO_SPAZZOLATO:   { id: 'ORO_SPAZZOLATO',   hex: '#B87A2A', name: 'Oro Spazzolato (Brushed Gold)', metalness: 0.86, roughness: 0.24 },
  GRIGIO_ANTRACITE: { id: 'GRIGIO_ANTRACITE', hex: '#4A4A4A', name: 'Grigio Antracite (Anthracite)', metalness: 0.84, roughness: 0.28 },
  GUNMETAL_DARK:    { id: 'GUNMETAL_DARK',    hex: '#2D2D2D', name: 'Gunmetal Dark',                 metalness: 0.78, roughness: 0.36 },
  BRONZE_SATIN:     { id: 'BRONZE_SATIN',     hex: '#8C6A3A', name: 'Bronze Satin',                  metalness: 0.68, roughness: 0.40 },
  TITANIUM_MATTE:   { id: 'TITANIUM_MATTE',   hex: '#5C5C5C', name: 'Titanium Matte',                metalness: 0.60, roughness: 0.50 },
}

export const RIM_COLORS = Object.values(WHEEL_FINISH_PRESETS)

const LEGACY_WHEEL_FINISH_ALIASES = {
  SILVER: 'ARGENTO_SILVER',
  GLOSS_BLACK: 'NERO_LUCIDO',
  SATIN_BLACK: 'GUNMETAL_DARK',
  GUNMETAL: 'GRIGIO_ANTRACITE',
}

export function resolveWheelFinishPreset(wheelFinish, rimColorHex) {
  if (wheelFinish && wheelFinish !== 'CUSTOM') {
    const normalizedId = LEGACY_WHEEL_FINISH_ALIASES[wheelFinish] || wheelFinish
    if (WHEEL_FINISH_PRESETS[normalizedId]) {
      return WHEEL_FINISH_PRESETS[normalizedId]
    }
  }
  if (rimColorHex) {
    const byHex = RIM_COLORS.find((c) => c.hex.toLowerCase() === rimColorHex.toLowerCase())
    if (byHex) return byHex
    return {
      id: 'CUSTOM',
      hex: rimColorHex,
      name: 'Custom Rim Finish',
      metalness: 0.82,
      roughness: 0.26,
    }
  }
  return WHEEL_FINISH_PRESETS.ARGENTO_SILVER
}

// Automotive Glass: realistic tint tones (preventing blowout/reflection corruption)
export const GLASS_COLORS = [
  { hex: '#161c24', name: 'OEM Clear (Light Tint)' },
  { hex: '#0a0d12', name: 'Nero Privacy Tint' },
  { hex: '#142218', name: 'European Green Acoustic' },
  { hex: '#1c2432', name: 'Smoked Blue Polarized' },
]

// Interior upholstery & leather tones
export const INTERIOR_COLORS = [
  { hex: '#1A1A1A', name: 'Nero', finish: 'Full Grain Leather' },
  { hex: '#8B0000', name: 'Rosso', finish: 'Semi-Aniline Leather' },
  { hex: '#8B5A2B', name: 'Cuoio', finish: 'Poltrona Frau Leather' },
  { hex: '#E6DAC8', name: 'Crema', finish: 'Alcantara & Nappa' },
]

export const DEFAULT_CAR_SLUG = 'ferrari-458'
