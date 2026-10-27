import { io } from 'socket.io-client'
import { API_BASE_URL, getAuthToken } from '@/lib/api'

export const connectAdminRealtime = () => {
  const token = getAuthToken()
  if (!token) return () => {}

  const socket = io(API_BASE_URL, { auth: { token } })
  const relay = (eventName) => (payload) => {
    window.dispatchEvent(new CustomEvent(eventName, { detail: payload }))
  }
  const onCreated = relay('admin:request-created')
  const onUpdated = relay('admin:request-updated')

  socket.on('admin:request-created', onCreated)
  socket.on('admin:request-updated', onUpdated)

  return () => {
    socket.off('admin:request-created', onCreated)
    socket.off('admin:request-updated', onUpdated)
    socket.disconnect()
  }
}
