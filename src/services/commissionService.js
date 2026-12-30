import { apiRequest } from './apiClient'

export function adminListCommissionsApi(token) {
  return apiRequest('/admin/commissions', {
    method: 'GET',
    token,
  })
}

export function adminCreateCommissionApi(token, payload) {
  return apiRequest('/admin/commissions', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateCommissionApi(token, id, payload) {
  return apiRequest(`/admin/commissions/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeleteCommissionApi(token, id) {
  return apiRequest(`/admin/commissions/${id}`, {
    method: 'DELETE',
    token,
  })
}

export function adminSyncReferralCommissionsApi(token) {
  return apiRequest('/admin/commissions/sync-referrals', {
    method: 'POST',
    token,
  })
}

export function adminDistributeBonusPoolApi(token, payload) {
  return apiRequest('/admin/commissions/distribute-pool', {
    method: 'POST',
    token,
    body: payload,
  })
}
