import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, clearAuthToken } from '@/lib/api'

const Clients = () => {
  const [clients, setClients] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  const loadClients = useCallback(async () => {
    try {
      const response = await apiFetch('/api/clients', {}, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de charger les clients.')
      setClients(result.clients)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    let isActive = true
    queueMicrotask(() => {
      if (isActive) loadClients()
    })
    return () => {
      isActive = false
    }
  }, [loadClients])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setIsSaving(true)
    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      const response = await apiFetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.get('firstName'),
          lastName: formData.get('lastName'),
          phone: formData.get('phone'),
          address: formData.get('address'),
        }),
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de créer le client.')
      setClients((current) => [...current, result.client].sort((a, b) =>
        `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'fr'),
      ))
      form.reset()
      setSuccess('Le client a été ajouté.')
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">Clients</h1>
        <p className="mt-1 text-sm text-[var(--muted-text)]">Les clients des demandes de devis et ceux ajoutés par l’administration.</p>
      </header>
      <form onSubmit={handleSubmit} className="mb-8 grid gap-4 rounded-xl border border-[var(--surface-border)] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-sm font-medium text-[var(--text)]">
          Prénom
          <input name="firstName" required maxLength={120} autoComplete="given-name" className="mt-2 h-11 w-full rounded-md border border-gray-300 px-3" />
        </label>
        <label className="text-sm font-medium text-[var(--text)]">
          Nom
          <input name="lastName" required maxLength={120} autoComplete="family-name" className="mt-2 h-11 w-full rounded-md border border-gray-300 px-3" />
        </label>
        <label className="text-sm font-medium text-[var(--text)]">
          Téléphone
          <input name="phone" type="tel" required pattern="[0-9]{10}" maxLength={10} inputMode="numeric" autoComplete="tel" className="mt-2 h-11 w-full rounded-md border border-gray-300 px-3" />
        </label>
        <label className="text-sm font-medium text-[var(--text)]">
          Adresse (facultative)
          <input name="address" maxLength={500} autoComplete="street-address" className="mt-2 h-11 w-full rounded-md border border-gray-300 px-3" />
        </label>
        <button type="submit" disabled={isSaving} className="self-end rounded-md bg-blue-950 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
          {isSaving ? 'Ajout…' : '+ Créer un client'}
        </button>
        {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-5">{error}</p>}
        {success && <p role="status" className="text-sm text-green-700 sm:col-span-2 lg:col-span-5">{success}</p>}
      </form>
      {isLoading && <p role="status" className="text-sm text-[var(--muted-text)]">Chargement des clients…</p>}
      {!isLoading && !error && clients.length === 0 && (
        <p className="rounded-lg border border-[var(--surface-border)] bg-white p-6 text-sm text-[var(--muted-text)]">Aucun client enregistré.</p>
      )}
      {clients.length > 0 && (
        <ul className="divide-y divide-[var(--surface-border)] rounded-xl border border-[var(--surface-border)] bg-white">
          {clients.map((client) => (
            <li key={client._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
              <div>
                <span className="font-semibold text-[var(--text)]">{client.firstName} {client.lastName}</span>
                {client.address && <p className="mt-1 text-sm text-[var(--muted-text)]">{client.address}</p>}
              </div>
              <a href={`tel:${client.phone}`} className="text-sm text-[var(--moss)] hover:underline">{client.phone}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Clients
