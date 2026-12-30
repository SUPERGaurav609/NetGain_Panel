import { apiRequest } from './apiClient'

export function registerAdminApi(payload) {
  return apiRequest('/admin/register', {
    method: 'POST',
    body: payload,
  })
}

export function loginAdminApi(payload) {
  return apiRequest('/admin/login', {
    method: 'POST',
    body: payload,
  })
}

export function getAdminProfileApi(token) {
  return apiRequest('/admin/profile', {
    method: 'GET',
    token,
  })
}

export function updateAdminProfileApi(token, payload) {
  return apiRequest('/admin/profile', {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function changeAdminPasswordApi(token, payload) {
  return apiRequest('/admin/change-password', {
    method: 'PUT',
    token,
    body: payload,
  })
}
