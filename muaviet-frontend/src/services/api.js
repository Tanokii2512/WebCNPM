const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
const TOKEN_KEY = 'muaviet_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* bỏ qua */
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  })

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || 'Lỗi kết nối máy chủ')
  }
  return data
}

export const authApi = {
  login: (identifier, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  register: (payload) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => null),
  getMe: () => apiRequest('/api/auth/me'),
  updateMe: (patch) =>
    apiRequest('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
}

export const catalogApi = {
  getCategories: () => apiRequest('/api/categories'),
  getToppings: () => apiRequest('/api/toppings'),
  getProducts: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiRequest(`/api/products${q ? `?${q}` : ''}`)
  },
  createProduct: (payload) =>
    apiRequest('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    apiRequest(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) =>
    apiRequest(`/api/products/${id}`, { method: 'DELETE' }),
  setAvailability: (id, isAvailable) =>
    apiRequest(`/api/products/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    }),
  getStores: () => apiRequest('/api/stores'),
  createStore: (payload) =>
    apiRequest('/api/stores', { method: 'POST', body: JSON.stringify(payload) }),
  updateStore: (id, payload) =>
    apiRequest(`/api/stores/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStore: (id) =>
    apiRequest(`/api/stores/${id}`, { method: 'DELETE' }),
}

export const orderApi = {
  getVouchers: () => apiRequest('/api/vouchers'),
  validateVoucher: (code, subtotal) =>
    apiRequest('/api/vouchers/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  createVoucher: (payload) =>
    apiRequest('/api/vouchers', { method: 'POST', body: JSON.stringify(payload) }),
  updateVoucher: (code, payload) =>
    apiRequest(`/api/vouchers/${code}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteVoucher: (code) =>
    apiRequest(`/api/vouchers/${code}`, { method: 'DELETE' }),

  createOrder: (payload) =>
    apiRequest('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => apiRequest('/api/orders/my'),
  getAllOrders: (params = {}) => {
    const q = new URLSearchParams({ limit: 100, ...params }).toString()
    return apiRequest(`/api/orders?${q}`)
  },
  updateStatus: (id, status) =>
    apiRequest(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  holdOrder: (id, reason) =>
    apiRequest(`/api/orders/${id}/hold`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  resumeOrder: (id) =>
    apiRequest(`/api/orders/${id}/resume`, { method: 'POST' }),
  cancelOrder: (id, reason) =>
    apiRequest(`/api/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  refundOrder: (id, amount, reason) => apiRequest('/api/orders/' + id + '/refund', { method: 'POST', body: JSON.stringify({ amount, reason }) }),
  completeRefund: (id) =>
    apiRequest(`/api/orders/${id}/refund/complete`, { method: 'POST' }),
}

export const communityApi = {
  getLoyaltyMe: () => apiRequest('/api/loyalty/me'),
  redeemReward: (rewardId) =>
    apiRequest('/api/loyalty/redeem', {
      method: 'POST',
      body: JSON.stringify({ rewardId }),
    }),
  createReview: (payload) =>
    apiRequest('/api/reviews', { method: 'POST', body: JSON.stringify(payload) }),
  getAllReviews: () => apiRequest('/api/reviews'),
  updateReview: (id, payload) =>
    apiRequest(`/api/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  createFeedback: (payload) =>
    apiRequest('/api/feedbacks', { method: 'POST', body: JSON.stringify(payload) }),
  getMyFeedbacks: () => apiRequest('/api/feedbacks/my'),
  getAllFeedbacks: () => apiRequest('/api/feedbacks'),
  updateFeedback: (id, payload) =>
    apiRequest(`/api/feedbacks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getAnnouncements: (all = false) =>
    apiRequest(`/api/announcements${all ? '?all=true' : ''}`),
  createAnnouncement: (payload) =>
    apiRequest('/api/announcements', { method: 'POST', body: JSON.stringify(payload) }),
  updateAnnouncement: (id, payload) =>
    apiRequest(`/api/announcements/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
}

export const adminApi = {
  getUsers: (params = {}) => {
    const q = new URLSearchParams({ limit: 100, ...params }).toString()
    return apiRequest(`/api/users?${q}`)
  },
  getUserDetail: (id) => apiRequest(`/api/users/${id}`),
  toggleLockUser: (id, isLocked) =>
    apiRequest(`/api/users/${id}/lock`, {
      method: 'PATCH',
      body: JSON.stringify({ isLocked }),
    }),
  getStaff: () => apiRequest('/api/staff'),
  createStaff: (payload) =>
    apiRequest('/api/staff', { method: 'POST', body: JSON.stringify(payload) }),
  updateStaff: (id, payload) =>
    apiRequest(`/api/staff/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStaff: (id) =>
    apiRequest(`/api/staff/${id}`, { method: 'DELETE' }),
  getReportSummary: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiRequest(`/api/reports/summary${q ? `?${q}` : ''}`)
  },
}