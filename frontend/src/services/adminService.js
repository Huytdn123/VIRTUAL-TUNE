import client from './client/httpClient'

export const adminService = {
  // Garages & Subscriptions
  getGarages: async () => {
    const res = await client.get('/admin/garages')
    return Array.isArray(res.data) ? res.data : []
  },
  createGarage: async (payload) => {
    const res = await client.post('/admin/garages', payload)
    return res.data
  },
  updateGarage: async (id, payload) => {
    const res = await client.put(`/admin/garages/${id}`, payload)
    return res.data
  },
  lockGarage: async (id) => {
    const res = await client.put(`/admin/garages/${id}/lock`)
    return res.data
  },
  unlockGarage: async (id) => {
    const res = await client.put(`/admin/garages/${id}/unlock`)
    return res.data
  },
  deleteGarage: async (id) => {
    const res = await client.delete(`/admin/garages/${id}`)
    return res.data
  },
  activateSubscription: async (garageId, payload) => {
    const res = await client.post(`/admin/garages/${garageId}/activate-subscription`, payload)
    return res.data
  },

  // Subscription Plans
  getPlans: async () => {
    const res = await client.get('/admin/plans')
    return Array.isArray(res.data) ? res.data : []
  },
  createPlan: async (payload) => {
    const res = await client.post('/admin/plans', payload)
    return res.data
  },
  updatePlan: async (id, payload) => {
    const res = await client.put(`/admin/plans/${id}`, payload)
    return res.data
  },

  // Global Cars Catalog
  getCars: async () => {
    const res = await client.get('/admin/cars')
    return Array.isArray(res.data) ? res.data : []
  },
  createCar: async (payload) => {
    const res = await client.post('/admin/cars', payload)
    return res.data
  },
  updateCar: async (id, payload) => {
    const res = await client.put(`/admin/cars/${id}`, payload)
    return res.data
  },
  deleteCar: async (id) => {
    const res = await client.delete(`/admin/cars/${id}`)
    return res.data
  },

  // Global Parts Catalog
  getParts: async () => {
    const res = await client.get('/admin/parts')
    return Array.isArray(res.data) ? res.data : []
  },
  createPart: async (payload) => {
    const res = await client.post('/admin/parts', payload)
    return res.data
  },
  updatePart: async (id, payload) => {
    const res = await client.put(`/admin/parts/${id}`, payload)
    return res.data
  },
  deletePart: async (id) => {
    const res = await client.delete(`/admin/parts/${id}`)
    return res.data
  },

  // Platform Metrics & Audit Logs
  getMetrics: async () => {
    const res = await client.get('/admin/metrics')
    return res.data
  },
  getAuditLogs: async (entityType = '') => {
    const res = await client.get('/admin/audit-logs', {
      params: entityType ? { entityType } : {}
    })
    return Array.isArray(res.data) ? res.data : []
  }
}

export function formatVnd(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '0 ₫'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount))
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function formatDateOnly(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  })
}

