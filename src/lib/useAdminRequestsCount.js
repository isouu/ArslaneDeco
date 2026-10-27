import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { apiFetch, clearAuthToken, getAuthToken } from '@/lib/api'

const REFRESH_INTERVAL_MS = 30_000

const useAdminRequestsCount = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [newCount, setNewCount] = useState(0)

  useEffect(() => {
    let isActive = true

    const loadNewCount = async () => {
      if (!getAuthToken()) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }

      try {
        const response = await apiFetch('/api/requests', {}, { authenticated: true })
        if (response.status === 401) {
          clearAuthToken()
          navigate('/login', { replace: true })
          return
        }

        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.message || 'Impossible de charger le nombre de nouvelles demandes.')
        }
        if (typeof result.unreadCount !== 'number' || result.unreadCount < 0) {
          throw new Error('Le serveur a renvoyé un nombre de nouvelles demandes invalide.')
        }

        if (isActive) setNewCount(result.unreadCount)
      } catch (error) {
        if (isActive) {
          console.error('Impossible de charger le nombre de nouvelles demandes :', error)
        }
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') loadNewCount()
    }

    queueMicrotask(loadNewCount)
    const refreshInterval = window.setInterval(refreshWhenVisible, REFRESH_INTERVAL_MS)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    window.addEventListener('admin:requests-updated', loadNewCount)
    window.addEventListener('admin:request-created', loadNewCount)
    window.addEventListener('admin:request-updated', loadNewCount)

    return () => {
      isActive = false
      window.clearInterval(refreshInterval)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.removeEventListener('admin:requests-updated', loadNewCount)
      window.removeEventListener('admin:request-created', loadNewCount)
      window.removeEventListener('admin:request-updated', loadNewCount)
    }
  }, [navigate, pathname])

  return newCount
}

export default useAdminRequestsCount
