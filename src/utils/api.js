export const API_BASE = 'http://localhost:4300/api'
export const TOKEN_KEY = 'convene_token'
export const REMEMBERED_EMAIL_KEY = 'convene_remembered_email'
export const THEME_KEY = 'convene_theme'

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch (err) {
    throw new Error(`Cannot reach Convene API at ${API_BASE}. Is the backend running?`)
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok) {
    const message = (body && body.error) || `Request failed (${response.status})`
    throw new Error(message)
  }
  return body
}
