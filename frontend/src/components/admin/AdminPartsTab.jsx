import React, { useState, useMemo, useRef, useEffect } from 'react'
import { adminService, formatVnd, formatDateTime } from '../../services/adminService'

const PART_CATEGORIES = [
  'Wheels & Rims',
  'Rear Spoilers',
  'Carbon Aero Kits',
  'Exhaust Systems',
  'Coilovers & Shocks',
  'Brake Systems',
  'Tires',
  'Interior'
]

const KNOWN_PART_GLBS = [
  '/models/parts/ferrari-458/wheels/work-vs-xx.glb',
  '/models/parts/ferrari-458/wheels/bbs-lm.glb',
  '/models/parts/ferrari-458/spoilers/big-country-labs-style-wing.glb'
]

const EMPTY_PART_FORM = {
  sku: '',
  partName: '',
  category: 'Wheels & Rims',
  brand: '',
  specifications: '',
  compatibleVehicles: '',
  priceVnd: 50000000,
  stockQuantity: 10,
  legalComplianceStatus: 'PASS',
  imageUrl: '/images/bbs-fi-r-wheel.jpg',
  assetUrl: '',
  material: '',
  badge: '',
  boltPattern: '',
  wheelDiameterInch: '',
  wheelWidthInch: '',
  offsetEt: '',
  centerBoreMm: '',
  minWheelDiameterInch: '',
  brakeDiscDiameterMm: '',
  dataSource: 'Manufacturer Spec'
}

function parseVehicleList(raw) {
  if (!raw || typeof raw !== 'string') return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function CompatibleVehiclesDropdown({ cars = [], value, onChange }) {
  const [open, setOpen] = useState(false)
  const [filterText, setFilterText] = useState('')
  const containerRef = useRef(null)

  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const selectedVehicles = useMemo(() => parseVehicleList(value), [value])

  const vehicleOptions = useMemo(() => {
    const map = new Map()
    cars.forEach((c) => {
      const label = `${c.brand || ''} ${c.model || ''}`.trim()
      if (!label) return
      if (!map.has(label.toLowerCase())) {
        map.set(label.toLowerCase(), {
          label,
          boltPattern: c.stockBoltPattern,
          year: c.yearManufactured,
          isCatalog: true
        })
      }
    })
    selectedVehicles.forEach((existing) => {
      if (!map.has(existing.toLowerCase())) {
        map.set(existing.toLowerCase(), {
          label: existing,
          boltPattern: null,
          year: null,
          isCatalog: false
        })
      }
    })
    return Array.from(map.values())
  }, [cars, selectedVehicles])

  const filteredOptions = useMemo(() => {
    const q = filterText.trim().toLowerCase()
    if (!q) return vehicleOptions
    return vehicleOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.boltPattern && opt.boltPattern.toLowerCase().includes(q))
    )
  }, [vehicleOptions, filterText])

  const isSelected = (label) =>
    selectedVehicles.some((v) => v.toLowerCase() === label.toLowerCase())

  const toggleVehicle = (label) => {
    const exists = isSelected(label)
    const next = exists
      ? selectedVehicles.filter((v) => v.toLowerCase() !== label.toLowerCase())
      : [...selectedVehicles, label]
    onChange(next.join(', '))
  }

  const selectAllCatalog = () => {
    const catalogLabels = vehicleOptions.filter((o) => o.isCatalog).map((o) => o.label)
    const nonCatalogSelected = selectedVehicles.filter(
      (v) => !catalogLabels.some((cl) => cl.toLowerCase() === v.toLowerCase())
    )
    onChange([...catalogLabels, ...nonCatalogSelected].join(', '))
  }

  const clearAll = () => {
    onChange('')
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] flex items-center justify-between gap-2 text-left hover:border-[#0213B2] focus:outline-none focus:border-[#0213B2] cursor-pointer"
      >
        <span className={`truncate ${selectedVehicles.length === 0 ? 'text-slate-400' : 'text-slate-900 dark:text-slate-100 font-medium'}`}>
          {selectedVehicles.length === 0
            ? 'Select compatible vehicles...'
            : `${selectedVehicles.length} vehicle(s) selected: ${selectedVehicles.join(', ')}`}
        </span>
        <span
          className="material-symbols-outlined text-base text-slate-400 shrink-0 transition-transform duration-150"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        >
          expand_more
        </span>
      </button>

      {selectedVehicles.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {selectedVehicles.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#EEF2FF] dark:bg-[#161C3B] text-[#0213B2] dark:text-[#93C5FD] border border-slate-200 dark:border-[#282A3A]"
            >
              <span>{v}</span>
              <button
                type="button"
                onClick={() => toggleVehicle(v)}
                className="hover:text-red-500 cursor-pointer flex items-center"
                title={`Remove ${v}`}
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 dark:border-[#282A3A] flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#1B1D28]">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-2 top-1.5 text-slate-400 text-sm">search</span>
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter vehicle or PCD..."
                className="w-full pl-7 pr-2 py-1 text-[11px] rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] focus:outline-none focus:border-[#0213B2]"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
              <button
                type="button"
                onClick={selectAllCatalog}
                className="text-[#0213B2] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={clearAll}
                className="text-slate-500 hover:text-red-500 hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-[#282A3A]">
            {filteredOptions.length === 0 ? (
              <div className="py-4 px-3 text-center text-[11px] text-slate-400">
                No vehicles found.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const checked = isSelected(opt.label)
                return (
                  <label
                    key={opt.label}
                    className={`flex items-center justify-between gap-2 px-3 py-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EEF2FF]/70 dark:bg-[#161C3B]/60'
                        : 'hover:bg-slate-50 dark:hover:bg-[#1B1D28]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleVehicle(opt.label)}
                        className="rounded border-slate-300 text-[#0213B2] focus:ring-[#0213B2] cursor-pointer"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {opt.label}
                      </span>
                      {!opt.isCatalog && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-mono">
                          Custom
                        </span>
                      )}
                    </div>
                    {opt.boltPattern && (
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {opt.boltPattern}
                      </span>
                    )}
                  </label>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminPartsTab({ parts, cars = [], onRefresh, onToast }) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingPart, setEditingPart] = useState(null)
  const [form, setForm] = useState(EMPTY_PART_FORM)
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  const categories = useMemo(() => {
    const set = new Set(PART_CATEGORIES)
    parts.forEach((p) => {
      if (p.category) set.add(p.category)
    })
    return Array.from(set)
  }, [parts])

  const filteredParts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return parts.filter((p) => {
      const matchSearch = !q || [p.sku, p.partName, p.brand, p.category, p.compatibleVehicles, p.specifications]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
      const matchCategory = categoryFilter === 'ALL' || p.category === categoryFilter
      return matchSearch && matchCategory
    })
  }, [parts, search, categoryFilter])

  const openCreate = () => {
    setEditingPart(null)
    setForm(EMPTY_PART_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditingPart(p)
    setForm({
      sku: p.sku || '',
      partName: p.partName || '',
      category: p.category || 'Wheels & Rims',
      brand: p.brand || '',
      specifications: p.specifications || '',
      compatibleVehicles: p.compatibleVehicles || '',
      priceVnd: p.priceVnd ?? 0,
      stockQuantity: p.stockQuantity ?? 10,
      legalComplianceStatus: p.legalComplianceStatus || 'PASS',
      imageUrl: p.imageUrl || '',
      assetUrl: p.assetUrl || '',
      material: p.material || '',
      badge: p.badge || '',
      boltPattern: p.boltPattern || '',
      wheelDiameterInch: p.wheelDiameterInch ?? '',
      wheelWidthInch: p.wheelWidthInch ?? '',
      offsetEt: p.offsetEt ?? '',
      centerBoreMm: p.centerBoreMm ?? '',
      minWheelDiameterInch: p.minWheelDiameterInch ?? '',
      brakeDiscDiameterMm: p.brakeDiscDiameterMm ?? '',
      dataSource: p.dataSource || ''
    })
    setFormError(null)
    setModalOpen(true)
  }

  // ADM-06 Acceptance criteria: cannot publish part without required fields (category, specs, compatible vehicles, etc.)
  const validateRequired = () => {
    const missing = []
    if (!form.sku.trim()) missing.push('SKU')
    if (!form.partName.trim()) missing.push('Part Name')
    if (!form.category.trim()) missing.push('Category')
    if (!form.brand.trim()) missing.push('Brand')
    if (!form.specifications.trim()) missing.push('Specifications')
    if (!form.compatibleVehicles.trim()) missing.push('Compatible Vehicles')
    if (form.priceVnd === '' || form.priceVnd == null || Number(form.priceVnd) < 0) missing.push('List Price (VND)')
    return missing
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const missing = validateRequired()
    if (missing.length > 0) {
      setFormError(`Cannot publish part without mandatory fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        sku: form.sku.trim().toUpperCase(),
        partName: form.partName.trim(),
        category: form.category.trim(),
        brand: form.brand.trim(),
        specifications: form.specifications.trim(),
        compatibleVehicles: form.compatibleVehicles.trim(),
        priceVnd: Number(form.priceVnd),
        stockQuantity: form.stockQuantity !== '' ? Number(form.stockQuantity) : 10,
        legalComplianceStatus: form.legalComplianceStatus,
        imageUrl: form.imageUrl.trim() || null,
        assetUrl: form.assetUrl.trim() || null,
        material: form.material.trim() || null,
        badge: form.badge.trim() || null,
        boltPattern: form.boltPattern.trim() || null,
        wheelDiameterInch: form.wheelDiameterInch !== '' ? Number(form.wheelDiameterInch) : null,
        wheelWidthInch: form.wheelWidthInch !== '' ? Number(form.wheelWidthInch) : null,
        offsetEt: form.offsetEt !== '' ? Number(form.offsetEt) : null,
        centerBoreMm: form.centerBoreMm !== '' ? Number(form.centerBoreMm) : null,
        minWheelDiameterInch: form.minWheelDiameterInch !== '' ? Number(form.minWheelDiameterInch) : null,
        brakeDiscDiameterMm: form.brakeDiscDiameterMm !== '' ? Number(form.brakeDiscDiameterMm) : null,
        dataSource: form.dataSource.trim() || null
      }
      if (editingPart) {
        await adminService.updatePart(editingPart.partId, payload)
        onToast(`Updated part "${payload.partName}"`)
      } else {
        await adminService.createPart(payload)
        onToast(`Published global part "${payload.partName}" (${payload.sku})`)
      }
      setModalOpen(false)
      await onRefresh()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save part record.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (part) => {
    if (!window.confirm(`Confirm deleting part "${part.partName}" (${part.sku})?`)) {
      return
    }
    try {
      await adminService.deletePart(part.partId)
      onToast(`Deleted part "${part.partName}"`)
      await onRefresh()
    } catch (err) {
      onToast(err.response?.data?.message || 'Cannot delete part referenced by existing quotations', 'error')
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#14151D] p-4 rounded-2xl border border-slate-200 dark:border-[#282A3A]">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-base">search</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, part name, brand, compatible vehicles..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-semibold"
          >
            <option value="ALL">All Categories ({parts.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">build_circle</span>
          <span>Add Global Part</span>
        </button>
      </div>

      {/* Parts Table */}
      <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-[11px] font-['Montserrat'] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Part / SKU</th>
                <th className="py-3 px-4">Category &amp; Fitment Vehicles</th>
                <th className="py-3 px-4">Specs &amp; Tolerance</th>
                <th className="py-3 px-4">Price &amp; 3D Mesh</th>
                <th className="py-3 px-4">Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A] text-xs">
              {filteredParts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No parts match the current filter.
                  </td>
                </tr>
              ) : (
                filteredParts.map((p) => (
                  <tr key={p.partId} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{p.partName}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-slate-600 dark:text-slate-300">
                          {p.sku}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">{p.brand}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-[#161C3B] text-[#0213B2] dark:text-[#60A5FA]">
                        {p.category}
                      </span>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2" title={p.compatibleVehicles}>
                        {p.compatibleVehicles || <span className="text-red-500">Missing compatible vehicles</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="text-[11px] text-slate-700 dark:text-slate-300 line-clamp-2" title={p.specifications}>
                        {p.specifications}
                      </div>
                      {(p.boltPattern || p.wheelDiameterInch || p.brakeDiscDiameterMm) && (
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                          {p.boltPattern ? `PCD ${p.boltPattern}` : ''}
                          {p.wheelDiameterInch ? ` · ${p.wheelDiameterInch}"×${p.wheelWidthInch ?? '—'}J ET${p.offsetEt ?? '—'}` : ''}
                          {p.brakeDiscDiameterMm ? ` · Rotor ${p.brakeDiscDiameterMm}mm (Min ${p.minWheelDiameterInch ?? '—'}")` : ''}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatVnd(p.priceVnd)}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {p.assetUrl ? (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            3D GLB
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-[#1B1D28]">
                            No 3D
                          </span>
                        )}
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          p.legalComplianceStatus === 'PASS'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}>
                          {p.legalComplianceStatus || 'PASS'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-[11px]">
                      <div className="text-slate-700 dark:text-slate-300">{p.dataSource || 'Catalog Standard'}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {p.updatedBy ? `${p.updatedBy} · ${formatDateTime(p.updatedAt)}` : '—'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] hover:text-[#0213B2] cursor-pointer"
                          title="Edit part"
                        >
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          title="Delete part"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Part Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between bg-[#0213B2] text-white">
              <div>
                <h3 className="text-sm font-bold font-['Montserrat']">
                  {editingPart ? `Edit Part: ${editingPart.sku}` : 'Publish New Global Part'}
                </h3>
                <p className="text-[11px] text-white/80">Category, specifications, compatible vehicles, and price are mandatory to publish (ADM-06)</p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-white/15 cursor-pointer">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 max-h-[82vh] overflow-y-auto text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-600 dark:text-red-300 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">SKU *</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="BBS-FIR-992"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Part Name *</label>
                  <input
                    type="text"
                    value={form.partName}
                    onChange={(e) => setForm({ ...form, partName: e.target.value })}
                    placeholder="BBS LM Forged Monoblock 20&quot;"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Brand *</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="BBS Germany"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">List Price (VND) *</label>
                  <input
                    type="number"
                    min={0}
                    value={form.priceVnd}
                    onChange={(e) => setForm({ ...form, priceVnd: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Technical Specifications *</label>
                <textarea
                  rows={2}
                  value={form.specifications}
                  onChange={(e) => setForm({ ...form, specifications: e.target.value })}
                  placeholder="PCD 5x114.3 • ET35 • Forged Monoblock Alloy..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Compatible Vehicles *</label>
                <CompatibleVehiclesDropdown
                  cars={cars}
                  value={form.compatibleVehicles}
                  onChange={(nextValue) => setForm({ ...form, compatibleVehicles: nextValue })}
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] space-y-2.5">
                <div className="font-bold text-[#0213B2] dark:text-[#60A5FA] uppercase text-[10px] tracking-wider">
                  Engineering Fitment &amp; Compliance Metadata
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block font-bold mb-1">PCD</label>
                    <input type="text" value={form.boltPattern} onChange={(e) => setForm({ ...form, boltPattern: e.target.value })} placeholder="5x114.3" className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Wheel Diam (in)</label>
                    <input type="number" step="0.5" value={form.wheelDiameterInch} onChange={(e) => setForm({ ...form, wheelDiameterInch: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Wheel Width (in)</label>
                    <input type="number" step="0.5" value={form.wheelWidthInch} onChange={(e) => setForm({ ...form, wheelWidthInch: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Offset ET</label>
                    <input type="number" value={form.offsetEt} onChange={(e) => setForm({ ...form, offsetEt: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Center Bore (mm)</label>
                    <input type="number" step="0.1" value={form.centerBoreMm} onChange={(e) => setForm({ ...form, centerBoreMm: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Brake Disc (mm)</label>
                    <input type="number" value={form.brakeDiscDiameterMm} onChange={(e) => setForm({ ...form, brakeDiscDiameterMm: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Min Wheel (in)</label>
                    <input type="number" step="0.5" value={form.minWheelDiameterInch} onChange={(e) => setForm({ ...form, minWheelDiameterInch: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Legal Status</label>
                    <select value={form.legalComplianceStatus} onChange={(e) => setForm({ ...form, legalComplianceStatus: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A]">
                      <option value="PASS">PASS</option>
                      <option value="WARNING">WARNING</option>
                      <option value="FAIL">FAIL</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">3D Mesh Path (.glb)</label>
                  <input
                    type="text"
                    list="vt-part-glb-list"
                    value={form.assetUrl}
                    onChange={(e) => setForm({ ...form, assetUrl: e.target.value })}
                    placeholder="/models/parts/ferrari-458/wheels/work-vs-xx.glb"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                  <datalist id="vt-part-glb-list">
                    {KNOWN_PART_GLBS.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold mb-1">Material</label>
                  <input
                    type="text"
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    placeholder="Forged Monoblock Alloy / Carbon Fiber"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Image URL</label>
                  <input type="text" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Default Stock Qty</label>
                  <input type="number" min={0} value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Data Source</label>
                  <input type="text" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]" />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200 dark:border-[#282A3A]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0213B2] text-white font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50">
                  {saving ? 'Saving...' : (editingPart ? 'Update Part' : 'Publish Part')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
