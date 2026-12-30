import { apiRequest } from './apiClient'

export function adminListTicketsApi(token) {
  return apiRequest('/admin/tickets', {
    method: 'GET',
    token,
  })
}

export function adminCreateTicketApi(token, payload) {
  return apiRequest('/admin/tickets', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateTicketApi(token, id, payload) {
  return apiRequest(`/admin/tickets/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeleteTicketApi(token, id) {
  return apiRequest(`/admin/tickets/${id}`, {
    method: 'DELETE',
    token,
  })
}
