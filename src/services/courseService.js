import { apiRequest } from './apiClient'

export function listPublicCoursesApi() {
  return apiRequest('/courses', { method: 'GET' })
}

export function adminListCoursesApi(token) {
  return apiRequest('/admin/courses', { token })
}

export function adminCreateCourseApi(token, payload) {
  return apiRequest('/admin/courses', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateCourseApi(token, id, payload) {
  return apiRequest(`/admin/courses/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  })
}

export function adminDeleteCourseApi(token, id) {
  return apiRequest(`/admin/courses/${id}`, {
    method: 'DELETE',
    token,
  })
}

export function adminSyncPdfCoursesApi(token) {
  return apiRequest('/admin/courses/sync-pdf', {
    method: 'POST',
    token,
  })
}

export function adminAddLessonApi(token, courseId, payload) {
  return apiRequest(`/admin/courses/${courseId}/lessons`, {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminDeleteLessonApi(token, courseId, lessonId) {
  return apiRequest(`/admin/courses/${courseId}/lessons/${lessonId}`, {
    method: 'DELETE',
    token,
  })
}
