import React, { useState, useMemo } from 'react'
import { adminService, formatDateTime } from '../../services/adminService'

const KNOWN_CAR_GLB_PATHS = [
  '/models/ferrari.glb',
  '/models/lamborghini.glb',
  '/models/porsche.glb',
  '/models/mclaren.glb',
  '/models/bmw.glb',
  '/models/bmw_f30.glb',
  '/models/vinfast/vf3-plus-2026/vinfast_vf3_plus_2026.glb'
]

const EMPTY_CAR_FORM = {
  slug: '',
  brand: '',
  model: '',
  yearManufactured: '2024–2026',
  bodyType: 'Supercar Coupé',
  tagline: '',
  stockBoltPattern: '5x114.3',
  stockWheelSizeInch: 20.0,
  stockWheelWidthInch: 9.0,
  stockOffsetEt: 45,
  stockCenterBoreMm: 67.1,
  stockBrakeDiscMm: 380,
  curbWeightKg: 1450,
  horsepower: 500,
  priceUsd: 150000,
  badge: '',
  accentColor: '#E60012',
  defaultBodyColor: '#CC0000',
  defaultRimColor: '#CCCCCC',
  defaultGlassColor: '#C8D8F0',
  model3dPath: '/models/ferrari.glb',
  status: 'READY_FOR_3D',
  dataSource: 'OEM Specification Sheet',
  specsJson: ''
}

export default function AdminCarsTab({ cars, onRefresh, onToast }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCar, setEditingCar] = useState(null)
  const [form, setForm] = useState(EMPTY_CAR_FORM)
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  const filteredCars = useMemo(() => {
    const q = search.trim().toLowerCase()
    return cars.filter((c) => {
      const matchSearch = !q || [c.brand, c.model, c.slug, c.stockBoltPattern, c.bodyType]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [cars, search, statusFilter])

  const openCreate = () => {
    setEditingCar(null)
    setForm(EMPTY_CAR_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (car) => {
    setEditingCar(car)
    setForm({
      slug: car.slug || '',
      brand: car.brand || '',
      model: car.model || '',
      yearManufactured: car.yearManufactured || '',
      bodyType: car.bodyType || '',
      tagline: car.tagline || '',
      stockBoltPattern: car.stockBoltPattern || '5x114.3',
      stockWheelSizeInch: car.stockWheelSizeInch ?? 20.0,
      stockWheelWidthInch: car.stockWheelWidthInch ?? 9.0,
      stockOffsetEt: car.stockOffsetEt ?? 45,
      stockCenterBoreMm: car.stockCenterBoreMm ?? 67.1,
      stockBrakeDiscMm: car.stockBrakeDiscMm ?? 380,
      curbWeightKg: car.curbWeightKg ?? 1400,
      horsepower: car.horsepower ?? 400,
      priceUsd: car.priceUsd ?? 100000,
      badge: car.badge || '',
      accentColor: car.accentColor || '#E60012',
      defaultBodyColor: car.defaultBodyColor || '#CC0000',
      defaultRimColor: car.defaultRimColor || '#CCCCCC',
      defaultGlassColor: car.defaultGlassColor || '#C8D8F0',
      model3dPath: car.model3dPath || '',
      status: car.status || 'READY_FOR_3D',
      dataSource: car.dataSource || '',
      specsJson: car.specsJson || ''
    })
    setFormError(null)
    setModalOpen(true)
  }

  const validateForm = () => {
    const missing = []
    if (!form.slug.trim()) missing.push('Slug')
    if (!form.brand.trim()) missing.push('Brand')
    if (!form.model.trim()) missing.push('Model')
    if (!form.yearManufactured.trim()) missing.push('Year')
    if (!form.bodyType.trim()) missing.push('Body Type')
    if (!form.stockBoltPattern.trim()) missing.push('PCD')
    if (form.stockWheelSizeInch === '' || form.stockWheelSizeInch == null) missing.push('Stock Wheel Size (inch)')
    if (form.curbWeightKg === '' || form.curbWeightKg == null) missing.push('Curb Weight (kg)')
    if (form.horsepower === '' || form.horsepower == null) missing.push('Horsepower')
    if (form.priceUsd === '' || form.priceUsd == null) missing.push('Price (USD)')
    if (!form.model3dPath.trim()) missing.push('3D Model Path (.glb)')
    return missing
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const missing = validateForm()
    if (missing.length > 0) {
      setFormError(`Missing required fields: ${missing.join(', ')}`)
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim().toLowerCase(),
        stockWheelSizeInch: Number(form.stockWheelSizeInch),
        stockWheelWidthInch: form.stockWheelWidthInch !== '' ? Number(form.stockWheelWidthInch) : null,
        stockOffsetEt: form.stockOffsetEt !== '' ? Number(form.stockOffsetEt) : null,
        stockCenterBoreMm: form.stockCenterBoreMm !== '' ? Number(form.stockCenterBoreMm) : null,
        stockBrakeDiscMm: form.stockBrakeDiscMm !== '' ? Number(form.stockBrakeDiscMm) : null,
        curbWeightKg: Number(form.curbWeightKg),
        horsepower: Number(form.horsepower),
        priceUsd: Number(form.priceUsd)
      }
      if (editingCar) {
        await adminService.updateCar(editingCar.carId, payload)
        onToast(`Updated vehicle "${payload.brand} ${payload.model}"`)
      } else {
        await adminService.createCar(payload)
        onToast(`Added "${payload.brand} ${payload.model}" to global catalog`)
      }
      setModalOpen(false)
      await onRefresh()
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save vehicle record.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (car) => {
    if (!window.confirm(`Confirm deleting vehicle "${car.brand} ${car.model}" (${car.slug}) from global catalog?`)) {
      return
    }
    try {
      await adminService.deleteCar(car.carId)
      onToast(`Deleted vehicle "${car.brand} ${car.model}"`)
      await onRefresh()
    } catch (err) {
      onToast(err.response?.data?.message || 'Cannot delete vehicle linked to saved 3D builds', 'error')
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
              placeholder="Search brand, model, slug, PCD..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0213B2]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-semibold"
          >
            <option value="ALL">All Vehicles ({cars.length})</option>
            <option value="READY_FOR_3D">READY_FOR_3D</option>
            <option value="STAGING">STAGING</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0213B2] hover:bg-[#0115BC] text-white text-xs font-['Montserrat'] font-bold uppercase tracking-wider shadow-sm cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">directions_car</span>
          <span>Add Vehicle</span>
        </button>
      </div>

      {/* Cars Table */}
      <div className="bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#282A3A] bg-slate-50 dark:bg-[#1B1D28] text-[11px] font-['Montserrat'] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Vehicle / Slug</th>
                <th className="py-3 px-4">OEM Fitment Specs</th>
                <th className="py-3 px-4">Performance &amp; Price</th>
                <th className="py-3 px-4">3D Model &amp; Status</th>
                <th className="py-3 px-4">Source / Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#282A3A] text-xs">
              {filteredCars.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No vehicles match the current filter.
                  </td>
                </tr>
              ) : (
                filteredCars.map((c) => (
                  <tr key={c.carId} className="hover:bg-slate-50/70 dark:hover:bg-[#1B1D28]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-slate-300"
                          style={{ backgroundColor: c.defaultBodyColor || '#CC0000' }}
                        />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {c.brand} {c.model}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {c.slug} · {c.yearManufactured} · {c.bodyType}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="font-bold text-[#0213B2] dark:text-[#60A5FA]">
                        PCD {c.stockBoltPattern} · {c.stockWheelSizeInch}&quot;×{c.stockWheelWidthInch ?? '—'}J
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        ET{c.stockOffsetEt ?? '—'} · CB {c.stockCenterBoreMm ?? '—'}mm · Rotor {c.stockBrakeDiscMm ?? '—'}mm
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {c.horsepower} hp · {c.curbWeightKg} kg
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        ${Number(c.priceUsd || 0).toLocaleString('en-US')}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.status === 'READY_FOR_3D'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}>
                        {c.status}
                      </span>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 truncate max-w-[200px]" title={c.model3dPath}>
                        {c.model3dPath}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-[11px]">
                      <div className="text-slate-700 dark:text-slate-300">{c.dataSource || 'System Seed'}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {c.updatedBy ? `${c.updatedBy} · ${formatDateTime(c.updatedAt)}` : '—'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] hover:border-[#0213B2] hover:text-[#0213B2] cursor-pointer"
                          title="Edit vehicle specs"
                        >
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-[#282A3A] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          title="Delete vehicle"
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

      {/* Create / Edit Car Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white dark:bg-[#14151D] rounded-2xl border border-slate-200 dark:border-[#282A3A] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282A3A] flex items-center justify-between bg-[#0213B2] text-white">
              <h3 className="text-sm font-bold font-['Montserrat']">
                {editingCar ? `Edit Vehicle: ${editingCar.brand} ${editingCar.model}` : 'Add New Global Vehicle'}
              </h3>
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
                  <label className="block font-bold mb-1">Slug * (unique)</label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="porsche-911-gt3"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Brand *</label>
                  <input
                    type="text"
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Porsche"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="911 Carrera (991)"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Year Manufactured *</label>
                  <input
                    type="text"
                    required
                    value={form.yearManufactured}
                    onChange={(e) => setForm({ ...form, yearManufactured: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Body Type *</label>
                  <input
                    type="text"
                    required
                    value={form.bodyType}
                    onChange={(e) => setForm({ ...form, bodyType: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  >
                    <option value="READY_FOR_3D">READY_FOR_3D</option>
                    <option value="STAGING">STAGING</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] space-y-2.5">
                <div className="font-bold text-[#0213B2] dark:text-[#60A5FA] uppercase text-[10px] tracking-wider">
                  OEM Fitment &amp; Performance Specifications
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold mb-1">PCD *</label>
                    <input type="text" required value={form.stockBoltPattern} onChange={(e) => setForm({ ...form, stockBoltPattern: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Wheel Diameter (in) *</label>
                    <input type="number" step="0.5" required value={form.stockWheelSizeInch} onChange={(e) => setForm({ ...form, stockWheelSizeInch: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Wheel Width (in)</label>
                    <input type="number" step="0.5" value={form.stockWheelWidthInch} onChange={(e) => setForm({ ...form, stockWheelWidthInch: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Offset ET (mm)</label>
                    <input type="number" value={form.stockOffsetEt} onChange={(e) => setForm({ ...form, stockOffsetEt: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Center Bore (mm)</label>
                    <input type="number" step="0.1" value={form.stockCenterBoreMm} onChange={(e) => setForm({ ...form, stockCenterBoreMm: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Brake Disc (mm)</label>
                    <input type="number" value={form.stockBrakeDiscMm} onChange={(e) => setForm({ ...form, stockBrakeDiscMm: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Curb Weight (kg) *</label>
                    <input type="number" min={100} required value={form.curbWeightKg} onChange={(e) => setForm({ ...form, curbWeightKg: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Horsepower (HP) *</label>
                    <input type="number" min={1} required value={form.horsepower} onChange={(e) => setForm({ ...form, horsepower: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Price (USD) *</label>
                    <input type="number" min={0} required value={form.priceUsd} onChange={(e) => setForm({ ...form, priceUsd: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#14151D] border border-slate-200 dark:border-[#282A3A] font-mono" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">3D Model Path (.glb) *</label>
                  <input
                    type="text"
                    required
                    list="vt-car-glb-list"
                    value={form.model3dPath}
                    onChange={(e) => setForm({ ...form, model3dPath: e.target.value })}
                    placeholder="/models/ferrari.glb"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A] font-mono"
                  />
                  <datalist id="vt-car-glb-list">
                    {KNOWN_CAR_GLB_PATHS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold mb-1">Technical Data Source</label>
                  <input
                    type="text"
                    value={form.dataSource}
                    onChange={(e) => setForm({ ...form, dataSource: e.target.value })}
                    placeholder="OEM Technical Manual / Wheel-Size.com"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Tagline</label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    placeholder="4.5L V8 · 562hp · 0-100: 3.4s"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#1B1D28] border border-slate-200 dark:border-[#282A3A]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-bold mb-1">Body Color</label>
                    <input type="color" value={form.defaultBodyColor} onChange={(e) => setForm({ ...form, defaultBodyColor: e.target.value })} className="w-full h-9 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Rim Color</label>
                    <input type="color" value={form.defaultRimColor} onChange={(e) => setForm({ ...form, defaultRimColor: e.target.value })} className="w-full h-9 rounded cursor-pointer" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Glass Color</label>
                    <input type="color" value={form.defaultGlassColor} onChange={(e) => setForm({ ...form, defaultGlassColor: e.target.value })} className="w-full h-9 rounded cursor-pointer" />
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-200 dark:border-[#282A3A]">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#282A3A] font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0213B2] text-white font-bold font-['Montserrat'] cursor-pointer disabled:opacity-50">
                  {saving ? 'Saving...' : (editingCar ? 'Update Vehicle' : 'Add Vehicle')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
