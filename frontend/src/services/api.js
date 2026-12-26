const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function parseApiError(data, status) {
  const fieldErrors = {}
  let message = `Request failed with HTTP ${status}`

  if (typeof data?.detail === 'string') {
    message = data.detail
  } else if (Array.isArray(data?.detail)) {
    const messages = []
    for (const item of data.detail) {
      const cleanMsg = (item?.msg || 'Invalid value').replace(
        /^Value error,\s*/i,
        '',
      )
      messages.push(cleanMsg)
      const loc = Array.isArray(item?.loc) ? item.loc : []
      const field = loc[loc.length - 1]
      if (typeof field === 'string' && !fieldErrors[field]) {
        fieldErrors[field] = cleanMsg
      }
    }
    if (messages.length > 0) {
      message = messages.join(' ')
    }
  }

  return { message, fieldErrors }
}

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body && !isFormData
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const { message, fieldErrors } = parseApiError(data, response.status)
    const error = new Error(message)
    error.status = response.status
    error.fieldErrors = fieldErrors
    error.data = data
    throw error
  }

  return data
}

export function checkHealth() {
  return request('/health')
}

export function registerUser({ name, email, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
}

export function loginUser({ email, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function logoutUser() {
  return request('/auth/logout', {
    method: 'POST',
  })
}

export function getCurrentUser() {
  return request('/auth/me')
}

export function getDashboard() {
  return request('/dashboard')
}

export function uploadProfileImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request('/users/upload-image', {
    method: 'POST',
    body: formData,
  })
}

export function uploadVideo(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request('/users/upload-video', {
    method: 'POST',
    body: formData,
  })
}

export function getUserMedia() {
  return request('/users/media')
}
