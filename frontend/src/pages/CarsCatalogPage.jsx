import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { carApi } from '../services/api'
import { useTheme } from '../contexts/ThemeContext'
import VehicleCardVisual from '../components/cars/VehicleCardVisual'

const BODY_FILTERS = [
  { id: 'ALL', label: 'All Vehicles' },
  { id: 'EURO', label: 'Euro' },
  { id: 'SEDAN', label: 'Sedan' },
  { id: 'COUPE', label: 'Coupé' },
  { id: 'SUPERCAR', label: 'Supercar' },
  { id: 'STANCE', label: 'Brakes & Stance Ready' },
]

const BRAND_MONOS = {
  BMW: { color: '#1D4ED8', short: 'BMW' },
  FERRARI: { color: '#DC2626', short: 'FER' },
  PORSCHE: { color: '#D97706', short: 'POR' },
  LAMBORGHINI: { color: '#EAB308', short: 'LAM' },
  MCLAREN: { color: '#EA580C', short: 'MCL' },
}

function matchesCarCategory(car, selectedCategory) {
  if (selectedCategory === 'ALL') return true
  const bType = (car.bodyType || '').toLowerCase()
  const slug = (car.slug || '').toLowerCase()
  const brand = (car.brand || '').toLowerCase()
  const categoryChecks = {
    EURO: () => ['bmw', 'ferrari', 'porsche', 'lamborghini', 'mclaren'].includes(brand),
    SEDAN: () => bType.includes('sedan') || slug.includes('f30'),
    COUPE: () => bType.includes('coup'),
    SUPERCAR: () => bType.includes('supercar'),
    STANCE: () => slug === 'bmw-320i-f30' || slug === 'ferrari-458',
  }
  const checker = categoryChecks[selectedCategory]
  return checker ? checker() : true
}

function matchesCarQuery(car, query) {
  if (!query) return true
  const haystack = `${car.brand} ${car.model} ${car.year} ${car.bodyType} ${car.tagline} ${car.stockBoltPattern}`.toLowerCase()
  return haystack.includes(query)
}

function CatalogResultsSection({ loading, error, filteredCars, isDark, onClearFilters, onSelectCar }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className={`h-64 rounded-2xl border animate-pulse ${
              isDark ? 'bg-white/[0.04] border-white/10' : 'bg-slate-200/70 border-slate-300'
            }`}
          />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className={`p-8 rounded-2xl border text-center ${
        isDark ? 'bg-rose-500/10 border-rose-500/30' : 'bg-rose-50 border-rose-300'
      }`}>
        <p className={`text-sm font-bold mb-2 ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            isDark ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
          }`}
        >
          Retry
        </button>
      </div>
    )
  }

  if (filteredCars.length === 0) {
    return (
      <div className={`p-10 rounded-2xl border text-center ${
        isDark ? 'bg-white/[0.04] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xs'
      }`} data-preserve-white={!isDark ? 'true' : undefined}>
        <span className={`material-symbols-outlined text-3xl mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>directions_car</span>
        <p className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>No vehicles matched your filter</p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-3 px-4 py-1.5 rounded-full bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold cursor-pointer"
        >
          Clear Filters
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {filteredCars.map((car) => {
        const isFlagshipCustom = car.slug === 'bmw-320i-f30' || car.slug === 'ferrari-458'
        return (
          <button
            key={car.slug}
            type="button"
            onClick={() => onSelectCar(car.slug)}
            data-preserve-white={!isDark ? 'true' : undefined}
            className={`group relative text-left rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col ${
              isDark
                ? 'bg-[#131520] border-white/15 hover:border-[#60A5FA] shadow-lg hover:shadow-[#0213B2]/25'
                : 'bg-white border-slate-200 hover:border-[#0213B2] shadow-sm hover:shadow-md'
            }`}
          >
            {/* Visual Studio Card Top */}
            <div className="relative">
              <VehicleCardVisual car={car} isDark={isDark} />

              {/* Brand & Year Overlay */}
              <div className="absolute top-2.5 left-3 flex items-center gap-1.5">
                <span
                  data-preserve-white={!isDark ? 'true' : undefined}
                  className={`px-2 py-0.5 rounded-md backdrop-blur-md border text-[10px] font-black uppercase tracking-wider ${
                    isDark ? 'bg-black/75 border-white/20 text-white' : 'bg-white/95 border-slate-300 text-slate-950 shadow-2xs'
                  }`}
                >
                  {car.brand}
                </span>
                <span
                  data-preserve-white={!isDark ? 'true' : undefined}
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                    isDark ? 'bg-black/70 text-slate-200 border border-white/15' : 'bg-white/90 text-slate-800 border border-slate-300/80'
                  }`}
                >
                  {car.year}
                </span>
              </div>

              {/* Top-right Feature Ribbon */}
              <div className="absolute top-2.5 right-3 flex items-center gap-1">
                {isFlagshipCustom ? (
                  <span className={`px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-bold uppercase ${
                    isDark
                      ? 'bg-emerald-950/85 border-emerald-400/50 text-emerald-300'
                      : 'bg-emerald-100 border-emerald-400 text-emerald-900 shadow-2xs'
                  }`}>
                    Stance · BBK · Aero
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-bold uppercase ${
                    isDark
                      ? 'bg-slate-900/85 border-blue-400/50 text-blue-200'
                      : 'bg-blue-100 border-blue-300 text-blue-900 shadow-2xs'
                  }`}>
                    3D Paint & Studio
                  </span>
                )}
              </div>
            </div>

            {/* Details Footer */}
            <div
              data-preserve-white={!isDark ? 'true' : undefined}
              className={`p-3.5 flex-1 flex flex-col justify-between gap-2.5 border-t ${
                isDark ? 'border-white/10 bg-[#10121c]' : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className={`text-sm font-black tracking-wide transition-colors ${
                    isDark ? 'text-white group-hover:text-[#93C5FD]' : 'text-slate-950 group-hover:text-[#0213B2]'
                  }`}>
                    {car.model}
                  </h2>
                  <span className={`text-xs font-mono font-bold shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    ${(car.price || 0).toLocaleString()}
                  </span>
                </div>
                <p className={`text-[11px] font-mono mt-0.5 truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {car.tagline}
                </p>
              </div>

              <div className={`pt-2 border-t flex items-center justify-between text-[10px] font-mono ${
                isDark ? 'border-white/10' : 'border-slate-200'
              }`}>
                <div className={`flex items-center gap-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  <span className={`px-1.5 py-0.5 rounded border font-semibold ${
                    isDark ? 'bg-white/[0.08] border-white/15 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-800'
                  }`}>
                    {car.stockBoltPattern || '5x120'}
                  </span>
                  <span className="font-semibold">{car.horsepower || 500} HP</span>
                </div>
                <span className={`font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform ${
                  isDark ? 'text-[#93C5FD]' : 'text-[#0213B2]'
                }`}>
                  <span>Tune in 3D</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </span>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

export default function CarsCatalogPage() {
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('ALL')
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  useEffect(() => {
    let active = true
    setLoading(true)
    carApi.getAll()
      .then((list) => {
        if (!active) return
        setCars(Array.isArray(list) ? list : [])
        setError(null)
      })
      .catch(() => {
        if (!active) return
        setError('Unable to load vehicles from backend catalog.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const brands = useMemo(() => {
    const counts = {}
    cars.forEach((c) => {
      if (!c.brand) return
      counts[c.brand] = (counts[c.brand] || 0) + 1
    })
    return Object.entries(counts).map(([brand, count]) => ({ brand, count }))
  }, [cars])

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return cars.filter((car) => {
      if (selectedBrand !== 'ALL' && car.brand?.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false
      }
      return matchesCarCategory(car, selectedCategory) && matchesCarQuery(car, q)
    })
  }, [cars, searchQuery, selectedBrand, selectedCategory])

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedBrand('ALL')
    setSelectedCategory('ALL')
  }

  return (
    <div className={`min-h-[calc(100vh-4rem)] flex flex-col select-none transition-colors duration-200 ${
      isDark ? 'bg-[#0b0c12] text-slate-50' : 'bg-[#F3F5FA] text-slate-900'
    }`}>
      {/* ── Top Discovery Header ──────────────────────────────────────────── */}
      <div
        data-preserve-bg={!isDark ? 'true' : undefined}
        className={`border-b backdrop-blur-md sticky top-16 z-30 ${
          isDark ? 'border-white/15 bg-[#10121b]/95' : 'border-slate-200 bg-[#F8FAFC]/95 shadow-2xs'
        }`}
      >
        <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
              isDark
                ? 'bg-[#0213B2]/35 border-[#6091C3]/50 text-[#93C5FD]'
                : 'bg-[#E8EDFF] border-[#BCC7D8] text-[#0213B2]'
            }`}>
              <span className="material-symbols-outlined text-lg">garage_home</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-sm lg:text-base font-black uppercase tracking-wider ${
                  isDark ? 'text-white' : 'text-slate-950'
                }`}>
                  3D Garage & Vehicle Catalog
                </h1>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  isDark
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}>
                  {filteredCars.length} Ready
                </span>
              </div>
              <p className={`text-[11px] font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Click any vehicle below to open full-screen 3D customization studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live Search Pill */}
            <div className="relative flex-1 min-w-[230px] sm:w-72">
              <span className={`material-symbols-outlined text-base absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}>
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-preserve-white={!isDark ? 'true' : undefined}
                placeholder="Search Make, Model, PCD (e.g. BMW, F30)..."
                className={`w-full pl-9 pr-8 py-2 rounded-full border text-xs outline-none transition-all ${
                  isDark
                    ? 'bg-[#161925] border-white/20 focus:border-[#60A5FA] text-white placeholder:text-slate-400'
                    : 'bg-white border-slate-300 focus:border-[#0213B2] text-slate-900 placeholder:text-slate-500 shadow-2xs'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${
                    isDark ? 'text-slate-300 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void navigate('/configurator')}
              className="px-3.5 py-2 rounded-full bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-[#0213B2]/25"
            >
              <span className="material-symbols-outlined text-sm">view_in_ar</span>
              <span>3D Studio</span>
            </button>
          </div>
        </div>

        {/* Horizontal Body Style & Origin Tabs */}
        <div
          style={{ scrollbarWidth: 'none' }}
          className="max-w-[1600px] mx-auto px-4 lg:px-6 pb-2.5 flex items-center gap-1.5 overflow-x-auto"
        >
          {BODY_FILTERS.map((cat) => {
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                data-preserve-white="true"
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#0213B2] text-white border-[#6091C3] shadow-sm'
                    : isDark
                      ? 'bg-white/[0.06] text-slate-200 border-white/15 hover:text-white hover:border-white/30'
                      : 'bg-white text-slate-700 border-slate-300 hover:text-slate-950 hover:bg-slate-100'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Main Content: Left Brand Rail + Vehicle Card Grid ───────────────── */}
      <div className="max-w-[1600px] w-full mx-auto flex-1 flex flex-col lg:flex-row gap-5 px-4 lg:px-6 py-5">
        {/* Left Vertical Brand Sidebar (Horizontal scrollable on small screens) */}
        <aside className="lg:w-44 shrink-0">
          <p className={`text-[10px] font-mono uppercase tracking-widest mb-2 hidden lg:block ${
            isDark ? 'text-slate-400' : 'text-slate-600 font-semibold'
          }`}>
            Car Makes
          </p>
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedBrand('ALL')}
              data-preserve-white={!isDark && selectedBrand !== 'ALL' ? 'true' : undefined}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer shrink-0 border ${
                selectedBrand === 'ALL'
                  ? isDark
                    ? 'bg-[#0213B2]/35 border-[#60A5FA] text-white'
                    : 'bg-[#E8EDFF] border-[#0213B2] text-[#0213B2]'
                  : isDark
                    ? 'bg-white/[0.05] border-white/15 text-slate-200 hover:text-white hover:bg-white/[0.1]'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-[#6091C3] shadow-2xs'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold ${
                  isDark ? 'bg-white/15 text-white' : 'bg-slate-200 text-slate-900'
                }`}>
                  ALL
                </span>
                <span>All Brands</span>
              </span>
              <span className={`text-[10px] font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{cars.length}</span>
            </button>

            {brands.map(({ brand, count }) => {
              const active = selectedBrand.toLowerCase() === brand.toLowerCase()
              const meta = BRAND_MONOS[brand.toUpperCase()] || { color: '#1D4ED8', short: brand.slice(0, 3).toUpperCase() }
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  data-preserve-white={!isDark && !active ? 'true' : undefined}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer shrink-0 border ${
                    active
                      ? isDark
                        ? 'bg-[#0213B2]/35 border-[#60A5FA] text-white'
                        : 'bg-[#E8EDFF] border-[#0213B2] text-[#0213B2]'
                      : isDark
                        ? 'bg-white/[0.05] border-white/15 text-slate-200 hover:text-white hover:bg-white/[0.1]'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-[#6091C3] shadow-2xs'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[9.5px] font-black font-mono text-white shrink-0"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.short}
                    </span>
                    <span className="truncate">{brand}</span>
                  </span>
                  <span className={`text-[10px] font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{count}</span>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Vehicle Cards Grid */}
        <section className="flex-1 min-w-0">
          <CatalogResultsSection
            loading={loading}
            error={error}
            filteredCars={filteredCars}
            isDark={isDark}
            onClearFilters={handleClearFilters}
            onSelectCar={(slug) => void navigate(`/configurator?car=${slug}`)}
          />
        </section>
      </div>
    </div>
  )
}
