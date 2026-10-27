export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const TOKEN_KEY = 'token'

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY)

export const setAuthToken = (token) => localStorage.setItem(TOKEN_KEY, token)

export const clearAuthToken = () => localStorage.removeItem(TOKEN_KEY)

export const apiFetch = (path, options = {}, { authenticated = false } = {}) => {
  const headers = new Headers(options.headers)

  if (authenticated) {
    const token = getAuthToken()
    if (!token) {
      throw new Error('Veuillez vous connecter pour continuer.')
    }
    headers.set('Authorization', `Bearer ${token}`)
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })
}
