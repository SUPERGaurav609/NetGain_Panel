import { apiRequest } from './apiClient'

export function adminListPaymentsApi(token) {
  return apiRequest('/admin/payments', {
    method: 'GET',
    token,
  })
}

export function adminCreatePaymentApi(token, payload) {
  return apiRequest('/admin/payments', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdatePaymentApi(token, id, payload) {
  return apiRequest(`/admin/payments/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeletePaymentApi(token, id) {
  return apiRequest(`/admin/payments/${id}`, {
    method: 'DELETE',
    token,
  })
}

export function adminSyncMemberPaymentsApi(token) {
  return apiRequest('/admin/payments/sync-members', {
    method: 'POST',
    token,
  })
}
