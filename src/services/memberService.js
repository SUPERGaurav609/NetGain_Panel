import { apiRequest } from './apiClient'

export function registerMemberApi(payload) {
  return apiRequest('/members/register', {
    method: 'POST',
    body: payload,
  })
}

export function loginMemberApi(payload) {
  return apiRequest('/members/login', {
    method: 'POST',
    body: payload,
  })
}

export function getMemberMeApi(token) {
  return apiRequest('/members/me', {
    method: 'GET',
    token,
  })
}

export function updateMemberMeApi(token, payload) {
  return apiRequest('/members/me', {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function resubmitMemberKycApi(token, payload) {
  return apiRequest('/members/me/kyc', {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function getMemberReferralsApi(token) {
  return apiRequest('/members/me/referrals', {
    method: 'GET',
    token,
  })
}

export function getMemberTeamApi(token) {
  return apiRequest('/members/me/team', {
    method: 'GET',
    token,
  })
}

export function getMemberCommissionsApi(token) {
  return apiRequest('/members/me/commissions', {
    method: 'GET',
    token,
  })
}

export function getMemberWithdrawalsApi(token) {
  return apiRequest('/members/me/withdrawals', {
    method: 'GET',
    token,
  })
}

export function createMemberWithdrawalApi(token, payload) {
  return apiRequest('/members/me/withdrawals', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function getMemberPaymentsApi(token) {
  return apiRequest('/members/me/payments', {
    method: 'GET',
    token,
  })
}

export function getMemberTicketsApi(token) {
  return apiRequest('/members/me/tickets', {
    method: 'GET',
    token,
  })
}

export function createMemberTicketApi(token, payload) {
  return apiRequest('/members/me/tickets', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function changeMemberPasswordApi(token, payload) {
  return apiRequest('/members/me/password', {
    method: 'PUT',
    token,
    body: payload,
  })
}

// Super Admin Member Management APIs
export function adminListMembersApi(token) {
  return apiRequest('/admin/members', {
    method: 'GET',
    token,
  })
}

export function adminCreateMemberApi(token, payload) {
  return apiRequest('/admin/members', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateMemberApi(token, id, payload) {
  return apiRequest(`/admin/members/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminUpdateMemberStatusApi(token, id, status) {
  return apiRequest(`/admin/members/${id}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  })
}

export function adminReviewMemberKycApi(token, id, action, rejectionReason = '') {
  return apiRequest(`/admin/members/${id}/kyc`, {
    method: 'PATCH',
    token,
    body: { action, rejectionReason },
  })
}

export function adminImpersonateMemberApi(token, id) {
  return apiRequest(`/admin/members/${id}/impersonate`, {
    method: 'POST',
    token,
  })
}

export function adminDeleteMemberApi(token, id) {
  return apiRequest(`/admin/members/${id}`, {
    method: 'DELETE',
    token,
  })
}

export function adminGetMemberNetworkApi(token, id) {
  return apiRequest(`/admin/members/${id}/network`, {
    method: 'GET',
    token,
  })
}
