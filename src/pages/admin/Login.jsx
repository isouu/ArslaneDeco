import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import LoginPage from '../../components/admin/LoginPage'
import { apiFetch, getAuthToken, setAuthToken } from '@/lib/api'

const Login = () => {
  const [error, setError] = useState('')
  const form = useForm({
    defaultValues: {
      username: '',
      password: '',
    },
  })
  const navigate = useNavigate()

  if (getAuthToken()) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async ({ username, password }) => {
    setError('')

    try {
      // The backend checks the credentials and returns a login token.
      const response = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Impossible de se connecter.')
      }
      if (!result.token) {
        throw new Error('Le serveur n’a pas renvoyé de jeton de connexion.')
      }

      // ProtectedRoute uses this token to allow dashboard access.
      setAuthToken(result.token)
      navigate('/admin', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    }
  }

  return (
    <LoginPage
      form={form}
      error={error}
      isSubmitting={form.formState.isSubmitting}
      handleSubmit={handleSubmit}
    />
  )
}

export default Login