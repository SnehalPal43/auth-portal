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
