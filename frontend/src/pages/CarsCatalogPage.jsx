import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { carApi } from '../services/api'
import VehicleCardVisual from '../components/cars/VehicleCardVisual'

const BODY_FILTERS = [
  { id: 'ALL', label: 'All Vehicles' },
  { id: 'EURO', label: 'Euro' },
  { id: 'JDM', label: 'JDM' },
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
  NISSAN: { color: '#E11D48', short: 'NIS' },
}

function matchesCarCategory(car, selectedCategory) {
  if (selectedCategory === 'ALL') return true
  const bType = (car.bodyType || '').toLowerCase()
  const slug = (car.slug || '').toLowerCase()
  const brand = (car.brand || '').toLowerCase()
  const categoryChecks = {
    EURO: () => ['bmw', 'ferrari', 'porsche', 'lamborghini', 'mclaren'].includes(brand),
    JDM: () => brand === 'nissan',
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

function CatalogResultsSection({ loading, error, filteredCars, onClearFilters, onSelectCar }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-64 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center">
        <p className="text-sm font-bold text-rose-300 mb-2">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
        >
          Retry
        </button>
      </div>
    )
  }

  if (filteredCars.length === 0) {
    return (
      <div className="p-10 rounded-2xl bg-white/[0.03] border border-white/10 text-center">
        <span className="material-symbols-outlined text-3xl text-white/30 mb-2">directions_car</span>
        <p className="text-sm font-bold text-white/80">No vehicles matched your filter</p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-3 px-4 py-1.5 rounded-full bg-[#0213B2] text-white text-xs font-bold cursor-pointer"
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
            className="group relative text-left rounded-2xl overflow-hidden bg-[#131520] border border-white/10 hover:border-[#6091C3] transition-all duration-200 shadow-lg hover:shadow-[#0213B2]/20 cursor-pointer flex flex-col"
          >
            {/* Visual Studio Card Top */}
            <div className="relative">
              <VehicleCardVisual car={car} />

              {/* Brand & Year Overlay */}
              <div className="absolute top-2.5 left-3 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/15 text-[10px] font-black uppercase tracking-wider text-white">
                  {car.brand}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/55 text-[10px] font-mono text-white/75">
                  {car.year}
                </span>
              </div>

              {/* Top-right Feature Ribbon (3DTuning style HD / Stance badge) */}
              <div className="absolute top-2.5 right-3 flex items-center gap-1">
                {isFlagshipCustom ? (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[9.5px] font-mono font-bold text-emerald-300 uppercase">
                    Stance · BBK · Aero
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/35 text-[9.5px] font-mono font-bold text-blue-200 uppercase">
                    3D Paint & Studio
                  </span>
                )}
              </div>
            </div>

            {/* Details Footer */}
            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 border-t border-white/10 bg-[#10121c]">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-black text-white tracking-wide group-hover:text-[#93C5FD] transition-colors">
                    {car.model}
                  </h2>
                  <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                    ${(car.price || 0).toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-white/50 font-mono mt-0.5 truncate">
                  {car.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center gap-2 text-white/60">
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
                    {car.stockBoltPattern || '5x120'}
                  </span>
                  <span>{car.horsepower || 500} HP</span>
                </div>
                <span className="font-bold text-[#93C5FD] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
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
    <div className="min-h-[calc(100vh-4rem)] bg-[#0b0c12] text-white flex flex-col select-none">
      {/* ── Top Discovery Header (3DTuning-inspired) ───────────────────────── */}
      <div className="border-b border-white/10 bg-[#10121b]/95 backdrop-blur-md sticky top-16 z-30">
        <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0213B2]/30 border border-[#6091C3]/40 flex items-center justify-center text-[#93C5FD]">
              <span className="material-symbols-outlined text-lg">garage_home</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm lg:text-base font-black uppercase tracking-wider text-white">
                  3D Garage & Vehicle Catalog
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  {filteredCars.length} Ready
                </span>
              </div>
              <p className="text-[11px] text-white/50 font-mono">
                Click any vehicle below to open full-screen 3D customization studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Live Search Pill */}
            <div className="relative flex-1 min-w-[230px] sm:w-72">
              <span className="material-symbols-outlined text-base text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Make, Model, PCD (e.g. BMW, F30)..."
                className="w-full pl-9 pr-8 py-2 rounded-full bg-white/[0.06] border border-white/15 focus:border-[#6091C3] text-xs text-white placeholder:text-white/35 outline-none transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => void navigate('/configurator')}
              className="px-3.5 py-2 rounded-full bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-[#0213B2]/30"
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
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-white text-[#0b0c12] border-white shadow-sm'
                    : 'bg-white/[0.04] text-white/60 border-white/10 hover:text-white hover:border-white/25'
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
          <p className="text-[10px] font-mono uppercase tracking-widest text-white/40 mb-2 hidden lg:block">
            Car Makes
          </p>
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedBrand('ALL')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer shrink-0 border ${
                selectedBrand === 'ALL'
                  ? 'bg-[#0213B2]/25 border-[#6091C3] text-white'
                  : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-[10px] font-mono">
                  ALL
                </span>
                <span>All Brands</span>
              </span>
              <span className="text-[10px] font-mono text-white/50">{cars.length}</span>
            </button>

            {brands.map(({ brand, count }) => {
              const active = selectedBrand.toLowerCase() === brand.toLowerCase()
              const meta = BRAND_MONOS[brand.toUpperCase()] || { color: '#6091C3', short: brand.slice(0, 3).toUpperCase() }
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer shrink-0 border ${
                    active
                      ? 'bg-[#0213B2]/25 border-[#6091C3] text-white'
                      : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-[9.5px] font-black font-mono text-white shrink-0"
                      style={{ backgroundColor: `${meta.color}40`, border: `1px solid ${meta.color}88` }}
                    >
                      {meta.short}
                    </span>
                    <span className="truncate">{brand}</span>
                  </span>
                  <span className="text-[10px] font-mono text-white/50">{count}</span>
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
            onClearFilters={handleClearFilters}
            onSelectCar={(slug) => void navigate(`/configurator?car=${slug}`)}
          />
        </section>
      </div>
    </div>
  )
}
