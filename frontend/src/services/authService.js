import client from './client/httpClient'

export const authApi = {
  login: async (username, password) => {
    const res = await client.post('/auth/login', { username, password })
    return res.data
  },
  registerGarage: async (payload) => {
    const res = await client.post('/auth/register-garage', payload)
    return res.data
  },
  checkEmail: async (email) => {
    const res = await client.get('/auth/check-email', { params: { email } })
    return res.data
  },
  validateVerifyEmailToken: async (token) => {
    const res = await client.get('/auth/verify-email/validate', { params: { token } })
    return res.data
  },
  verifyEmail: async (token) => {
    const res = await client.post('/auth/verify-email', { token })
    return res.data
  },
  resendVerification: async (payload) => {
    const res = await client.post('/auth/resend-verification', payload)
    return res.data
  },
  changeUnverifiedEmail: async (payload) => {
    const res = await client.post('/auth/change-unverified-email', payload)
    return res.data
  },
  forgotPassword: async (payload) => {
    const res = await client.post('/auth/forgot-password', payload)
    return res.data
  },
  validateResetToken: async (token) => {
    const res = await client.get('/auth/reset-password/validate', { params: { token } })
    return res.data
  },
  resetPassword: async (payload) => {
    const res = await client.post('/auth/reset-password', payload)
    return res.data
  },
  logout: async () => {
    try {
      const res = await client.post('/auth/logout')
      return res.data
    } catch {
      return { success: true }
    }
  },
  getMe: async () => {
    const res = await client.get('/auth/me')
    return res.data
  },
  getAllUsers: async (garageId = null) => {
    const params = garageId ? { garageId } : {}
    const res = await client.get('/auth/users', { params })
    return res.data
  },
  inviteStaff: async (payload) => {
    const res = await client.post('/auth/invitations', payload)
    return res.data
  },
  resendInvitation: async (invitationOrUserId, frontendOrigin) => {
    const res = await client.post(`/auth/invitations/${invitationOrUserId}/resend`, { frontendOrigin })
    return res.data
  },
  cancelInvitation: async (invitationOrUserId) => {
    const res = await client.delete(`/auth/invitations/${invitationOrUserId}`)
    return res.data
  },
  validateInvitation: async (token) => {
    const res = await client.get('/auth/invitations/validate', { params: { token } })
    return res.data
  },
  acceptInvitation: async (payload) => {
    const res = await client.post('/auth/invitations/accept', payload)
    return res.data
  },
  updateUserRole: async (id, role, workGroup) => {
    const res = await client.put(`/auth/users/${id}/role`, { role, workGroup })
    return res.data
  },
  getHandoverSummary: async (id) => {
    const res = await client.get(`/auth/users/${id}/handover-summary`)
    return res.data
  },
  updateUserStatus: async (id, status, handoverPayload = {}) => {
    const res = await client.patch(`/auth/users/${id}/status`, {
      status,
      ...handoverPayload
    })
    return res.data
  },
  sendStaffResetLink: async (id, frontendOrigin) => {
    const res = await client.post(`/auth/users/${id}/send-reset-link`, { frontendOrigin })
    return res.data
  },
  deleteOrArchiveUser: async (id, handoverPayload = null) => {
    const config = handoverPayload ? { data: handoverPayload } : {}
    const res = await client.delete(`/auth/users/${id}`, config)
    return res.data
  }
}

export const userApi = {
  getProfile: async () => {
    const res = await client.get('/user/profile')
    return res.data
  },
  updateProfile: async (data) => {
    const res = await client.put('/user/profile', data)
    return res.data
  },
  changePassword: async (data) => {
    const res = await client.post('/user/change-password', data)
    return res.data
  },
  logoutAllDevices: async () => {
    const res = await client.post('/user/logout-all')
    return res.data
  }
}

export const subscriptionApi = {
  getPlans: async () => {
    const res = await client.get('/subscriptions/plans')
    return res.data
  },
  getMySummary: async () => {
    const res = await client.get('/subscriptions/my-summary')
    return res.data
  },
  requestUpgrade: async (payload) => {
    const res = await client.post('/subscriptions/upgrade-request', payload)
    return res.data
  }
}

export const adminApi = {
  verifyUserEmailManually: async (userId) => {
    const res = await client.post(`/admin/users/${userId}/verify-email`)
    return res.data
  },
  listGarages: async () => {
    const res = await client.get('/admin/garages/filter-options')
    return res.data
  }
}
