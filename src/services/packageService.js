import { apiRequest } from './apiClient'

export function listPublicPackagesApi() {
  return apiRequest('/packages')
}

export function adminListPackagesApi(token) {
  return apiRequest('/admin/packages', { token })
}

export function adminCreatePackageApi(token, payload) {
  return apiRequest('/admin/packages', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdatePackageApi(token, id, payload) {
  return apiRequest(`/admin/packages/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeletePackageApi(token, id) {
  return apiRequest(`/admin/packages/${id}`, {
    method: 'DELETE',
    token,
  })
}

export function adminSyncPdfPackagesApi(token) {
  return apiRequest('/admin/packages/sync-pdf', {
    method: 'POST',
    token,
  })
}
