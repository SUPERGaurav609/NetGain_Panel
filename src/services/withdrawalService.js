import { apiRequest } from './apiClient'

export function adminListWithdrawalsApi(token) {
  return apiRequest('/admin/withdrawals', {
    method: 'GET',
    token,
  })
}

export function adminCreateWithdrawalApi(token, payload) {
  return apiRequest('/admin/withdrawals', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateWithdrawalApi(token, id, payload) {
  return apiRequest(`/admin/withdrawals/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeleteWithdrawalApi(token, id) {
  return apiRequest(`/admin/withdrawals/${id}`, {
    method: 'DELETE',
    token,
  })
}
