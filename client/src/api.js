const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    const error = new Error('Unable to connect to Sweety. Check that the server is running.')
    error.status = 0
    throw error
  }

  let data
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok || !data?.success) {
    const error = new Error(data?.message || 'The request could not be completed. Please try again.')
    error.status = response.status
    throw error
  }

  return data
}
