import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { apiFetch, clearAuthToken, getAuthToken } from '@/lib/api'

const getTokenExpiration = (token) => {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(window.atob(base64))
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null
  } catch {
    return null
  }
}

const ProtectedRoute = ({ children }) => {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    const token = getAuthToken()
    let isCurrent = true
    let expirationTimer

    if (!token) {
      setStatus('denied')
      return undefined
    }

    const expiresAt = getTokenExpiration(token)
    if (expiresAt) {
      const remainingTime = expiresAt - Date.now()
      if (remainingTime <= 0) {
        clearAuthToken()
        setStatus('denied')
        return undefined
      }

      expirationTimer = window.setTimeout(() => {
        isCurrent = false
        clearAuthToken()
        setStatus('denied')
      }, remainingTime)
    }

    apiFetch('/api/auth/me', {}, { authenticated: true })
      .then((response) => {
        if (!response.ok) throw new Error('Invalid or expired token')
        if (isCurrent) setStatus('ok')
      })
      .catch(() => {
        clearAuthToken()
        if (isCurrent) setStatus('denied')
      })

    return () => {
      isCurrent = false
      window.clearTimeout(expirationTimer)
    }
  }, [])

  if (status === 'checking') return <p className="p-8">Loading...</p>
  if (status === 'denied') return <Navigate to="/login" replace />
  return children
}

export default ProtectedRoute
