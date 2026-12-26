const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export async function checkHealth() {
  const response = await fetch(`${API_BASE_URL}/health`, {
    credentials: 'include',
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      data?.detail || `Backend returned HTTP ${response.status}`
    const error = new Error(message)
    error.data = data
    error.status = response.status
    throw error
  }

  return data
}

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

export async function registerUser({ name, email, password }) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ name, email, password }),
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
