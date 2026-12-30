import { apiRequest } from './apiClient'

export function adminGetSettingsApi(token) {
  return apiRequest('/admin/settings', {
    method: 'GET',
    token,
  })
}

export function adminUpdateSettingsApi(token, payload) {
  return apiRequest('/admin/settings', {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminResetSettingsApi(token) {
  return apiRequest('/admin/settings/reset', {
    method: 'POST',
    token,
  })
}
