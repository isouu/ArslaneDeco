import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  AlertTriangle,
  Inbox,
  LoaderCircle,
  MapPin,
  Phone,
  Search,
} from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import { propertyTypes } from '@/lib/estimatorCatalog'

// --- HELPER FORMATTERS ---
const formatDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))

/* Hues chaleureuses dans les tons café/caramel pour l'avatar */
const identityTints = [
  { backgroundColor: '#75434A', color: '#FFFFFF', border: '1px solid #5E3239' },
  { backgroundColor: '#A77B58', color: '#FFFFFF', border: '1px solid #896143' },
]
const identityTint = (seed = '') => {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return identityTints[hash % identityTints.length]
}

const getInitials = (firstName = '', lastName = '') =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?'

/* Disque neutre café clair pour les icônes */
const IconDisc = ({ icon: Icon }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3ECE5] text-[#8C6B4F] ring-1 ring-[#8C6B4F]/15 transition-transform duration-200 group-hover:scale-105">
    <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
  </span>
);


const InfoCell = ({ icon, label, sub, action, children }) => (
  <div className="group flex min-w-0 items-center gap-3.5 p-4 transition-colors hover:bg-[#F5F7F7]">
    <IconDisc icon={icon} />
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C6B4F]">{label}</p>
      <div className="truncate text-sm font-semibold text-[#17212D]">{children}</div>
      {sub && <p className="mt-0.5 truncate text-xs text-[#344D55]">{sub}</p>}
    </div>
    {action}
  </div>
)

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#344D55]'
const serviceBadgeClass =
  'inline-flex items-center rounded-full border border-[#8C6B4F]/25 bg-[#B8860B] px-3 py-1.5 text-xs font-semibold leading-5 text-[#1A100C] shadow-sm'
const mainServiceBadgeClass =
  'inline-flex items-center rounded-full bg-[#9A6B59] px-3.5 py-1.5 text-xs font-semibold leading-5 text-white shadow-sm'
const serviceDetailBadgeClass =
  'inline-flex items-center rounded-xl border border-[#E4D3B8] bg-[#F5EDE0] px-3 py-1.5 text-xs font-medium leading-5 text-[#715638]'
const finishBadgeClass =
  'inline-flex items-center rounded-xl border border-[#E4D3B8] bg-[#F5EDE0] px-3 py-1.5 text-xs font-medium leading-5 text-[#9A6B59]'

const Requests = () => {
  const [requests, setRequests] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedPhone, setCopiedPhone] = useState('')
  const [query, setQuery] = useState('')
  const [reviewingDuplicateId, setReviewingDuplicateId] = useState('')
  const [expandedRequestIds, setExpandedRequestIds] = useState(() => new Set())
  const [markingReadId, setMarkingReadId] = useState('')
  const navigate = useNavigate()

  const loadRequests = useCallback(async () => {
    try {
      const response = await apiFetch('/api/requests', {}, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de charger les demandes.')
      if (!Array.isArray(result.requests)) throw new Error('Réponse invalide du serveur.')
      setRequests(result.requests)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  const copyPhone = async (phone) => {
    try {
      await navigator.clipboard.writeText(phone)
      setCopiedPhone(phone)
      window.setTimeout(() => setCopiedPhone(''), 1800)
    } catch {
      setError('Impossible de copier le numéro de téléphone.')
    }
  }

  const toggleRequest = async (request) => {
    const isExpanded = expandedRequestIds.has(request._id)
    setExpandedRequestIds((current) => {
      const next = new Set(current)
      if (isExpanded) next.delete(request._id)
      else next.add(request._id)
      return next
    })
    if (isExpanded || request.isRead) return

    setMarkingReadId(request._id)
    setError('')
    try {
      const response = await apiFetch(`/api/requests/${request._id}/read`, { method: 'PATCH' }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de marquer la demande comme lue.')
      setRequests((current) => current.map((item) => item._id === request._id ? result.request : item))
      window.dispatchEvent(new CustomEvent('admin:request-updated', { detail: result.request }))
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
      setExpandedRequestIds((current) => {
        const next = new Set(current)
        next.delete(request._id)
        return next
      })
    } finally {
      setMarkingReadId('')
    }
  }

  const markDuplicateReviewed = async (requestId) => {
    setReviewingDuplicateId(requestId)
    setError('')
    try {
      const response = await apiFetch(`/api/requests/${requestId}/duplicate-review`, {
        method: 'PATCH',
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de mettre à jour le signalement.')
      setRequests((current) => current.map((request) => request._id === requestId ? result.request : request))
      window.dispatchEvent(new CustomEvent('admin:request-updated', { detail: result.request }))
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    } finally {
      setReviewingDuplicateId('')
    }
  }

  useEffect(() => {
    let isActive = true
    queueMicrotask(() => {
      if (isActive) loadRequests()
    })
    return () => {
      isActive = false
    }
  }, [loadRequests])

  useEffect(() => {
    const addRequest = (event) => {
      const incoming = event.detail
      if (!incoming?._id) return
      setRequests((current) => [incoming, ...current.filter((request) => request._id !== incoming._id)])
    }
    const updateRequest = (event) => {
      const incoming = event.detail
      if (!incoming?._id) return
      setRequests((current) => current.map((request) => request._id === incoming._id ? incoming : request))
    }
    window.addEventListener('admin:request-created', addRequest)
    window.addEventListener('admin:request-updated', updateRequest)
    return () => {
      window.removeEventListener('admin:request-created', addRequest)
      window.removeEventListener('admin:request-updated', updateRequest)
    }
  }, [])

  const visibleRequests = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return requests
    return requests.filter((request) =>
      [request.firstName, request.lastName, request.phone, request.wilaya, request.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [requests, query])

  const countLabel = `${visibleRequests.length} demande${visibleRequests.length > 1 ? 's' : ''}`

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-[#17212D]">
      {/* Header section */}
      <header className="flex flex-col justify-between gap-5 border-b border-[#E1E6E8] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17212D] sm:text-3xl">Demandes de devis</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#344D55]">Retrouvez les coordonnées et les besoins de vos clients au même endroit.</p>
        </div>
        {!isLoading && !error && (
         <div className="group relative inline-flex items-center gap-3.5 rounded-full border border-[#D4A017]/30 bg-white/70 px-4 py-3 shadow-lg shadow-[#1A100C]/5 backdrop-blur-md transition-all duration-300 hover:border-[#D4A017]/60 hover:bg-white/85">
        
            {/* Icône sur disque or translucide */}
            <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#D4A017]/25 bg-[#FAF3E0]/80 text-[#B8860B] shadow-inner backdrop-blur-sm">
              <Inbox size={20} strokeWidth={2.2} aria-hidden="true" />
            </span>

            <span className="relative">
              <span className="block text-xl font-black leading-tight tracking-tight text-[#1A100C]">
                {requests.length}
              </span>
              <span className="mt-0.5 block text-[11px] font-bold uppercase tracking-wider text-[#735A48]">
                demande{requests.length > 1 ? 's' : ''} reçue{requests.length > 1 ? 's' : ''}
              </span>
            </span>
          </div>
        )}
      </header>

      {/* Control bar */}
      {!isLoading && requests.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-md">
            <span className="sr-only">Rechercher une demande</span>
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nom, téléphone, wilaya..."
              className={`h-15 w-full rounded-4xl border border-gray-700 bg-white pl-10 pr-4 text-sm text-[#17212D] shadow-sm transition-colors placeholder:text-[#8C6B4F] hover:border-[#C6A477] focus:border-[#344D55] focus:outline-none focus:ring-2 focus:ring-[#344D55]/15 ${focusRing}`}
            />
          </label>
          <span className="text-sm font-medium text-[#344D55]" aria-live="polite">
            Affichage de <span className="font-semibold text-[#17212D]">{countLabel}</span>
          </span>
        </div>
      )}

      {/* State Feedback */}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}
      {isLoading && (
        <div role="status" className="flex flex-col items-center rounded-2xl border border-[#E1E6E8] bg-white px-6 py-14 text-center text-sm font-medium text-[#344D55] shadow-sm">
          <LoaderCircle size={24} className="mb-3 animate-spin text-[#344D55]" aria-hidden="true" />
          Chargement des demandes…
        </div>
      )}
      {!isLoading && !error && requests.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#C6A477]/60 bg-white px-6 py-14 text-center text-sm text-[#344D55] shadow-sm">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E9EEF0] text-[#344D55]"><Inbox size={22} aria-hidden="true" /></span>
          <h2 className="text-base font-semibold text-[#17212D]">Aucune demande pour le moment</h2>
        </div>
      )}
      {!isLoading && requests.length > 0 && visibleRequests.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#C6A477]/60 bg-white px-6 py-12 text-center text-sm text-[#344D55] shadow-sm">
          <Search size={22} className="mb-3 text-[#8C6B4F]" aria-hidden="true" />
          Aucune demande ne correspond à « <span className="font-semibold text-[#17212D]">{query.trim()}</span> ».
        </div>
      )}

      {/* Cards list */}
      <ul className="space-y-5">
        {visibleRequests.map((request) => {
          const client = request.client
          const clientName = `${request.firstName} ${request.lastName}`
          const propertyLabel =
            propertyTypes.find((item) => item.value === request.propertyType)?.label || request.propertyType
          const hasLocation = Boolean(request.wilaya || request.address)
          const measurementMode = request.measurementMode || (request.projectItems?.length ? 'known' : 'unknown')

          return (
            <li
              key={request._id}
              className="overflow-hidden rounded-2xl border border-[#E1E6E8] bg-white shadow-sm transition-all duration-200 hover:border-[#C6A477] hover:shadow-md"
            >
              {/* Header de la carte : Client & CTA */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E1E6E8] bg-[#F7F8F8] p-5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    style={identityTint(clientName)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-xs"
                  >
                    {getInitials(request.firstName, request.lastName)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold tracking-tight text-[#17212D] sm:text-lg">{clientName}</h2>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-black/70">
                      <CalendarClock size={13} strokeWidth={1.8} className="text-black" aria-hidden="true" />
                      {formatDate(request.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {request.status === 'visit_pending' && <span className="rounded-full bg-[#344D55] px-3 py-1.5 text-xs font-bold text-white">Visite à organiser</span>}
                  {!request.isRead && (
                    <span className="rounded-full border border-[#D1A044]/50 bg-[#D1A044]/15 px-3 py-1.5 text-xs font-bold text-[#76520C]">
                      Nouvelle
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleRequest(request)}
                    disabled={markingReadId === request._id}
                    aria-expanded={expandedRequestIds.has(request._id)}
                    className={`inline-flex h-10 items-center gap-2 rounded-xl border border-[#344D55]/20 bg-white px-3 text-xs font-semibold text-[#17212D] transition hover:border-[#344D55]/50 hover:bg-[#F2F5F6] disabled:opacity-60 ${focusRing}`}
                  >
                    {markingReadId === request._id ? 'Ouverture…' : expandedRequestIds.has(request._id) ? 'Fermer' : 'Ouvrir'}
                    {expandedRequestIds.has(request._id) ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                  </button>
                </div>

                {request.potentialDuplicate && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle size={15} aria-hidden="true" />
                    <span>Doublon potentiel · {request.duplicateAttemptCount || 1} signalement(s)</span>
                    <button
                      type="button"
                      disabled={reviewingDuplicateId === request._id}
                      onClick={() => markDuplicateReviewed(request._id)}
                      className="rounded-lg bg-amber-900 px-2.5 py-1.5 text-white hover:bg-amber-800 disabled:opacity-60"
                    >
                      {reviewingDuplicateId === request._id ? 'Vérification…' : 'Marquer vérifiée'}
                    </button>
                  </div>
                )}
                <Link
                  to={`/admin/invoices/new?clientId=${encodeURIComponent(client?._id ? String(client._id) : '')}&requestId=${encodeURIComponent(request._id)}`}
                  state={{
                    clientId: client?._id ? String(client._id) : '',
                    description: request.services.join('\n'),
                    requestId: request._id,
                    projectItems: request.projectItems || [],
                  }}
                  className={`inline-flex h-10 items-center justify-center rounded-xl bg-[#1B2A32] px-5 text-xs font-semibold tracking-wide text-white shadow-sm transition-all hover:bg-[#162026] hover:shadow-md active:scale-[0.98] ${focusRing}`}
                >
                  Créer une facture
                </Link>
              </div>

              {/* Grid 3 colonnes : Phone, Map, Property */}
              <div className="grid divide-y divide-[#E1E6E8] border-b border-[#E1E6E8] md:grid-cols-3 md:divide-x md:divide-y-0">
                <InfoCell
                  icon={Phone}
                  label="Téléphone"
                  action={
                    <button
                      type="button"
                      onClick={() => copyPhone(request.phone)}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DDE3E6] bg-white px-2.5 text-xs font-medium text-[#344D55] shadow-2xs transition-colors hover:bg-[#F2F5F6] ${focusRing}`}
                      aria-label={`Copier le numéro ${request.phone}`}
                    >
                      {copiedPhone === request.phone ? (
                        <Check size={15} className="text-[#344D55]" aria-hidden="true" />
                      ) : (
                        <Copy size={14} className="text-[#52504f]" aria-hidden="true" />
                      )}
                      {copiedPhone === request.phone ? 'Copié' : 'Copier'}
                    </button>
                  }
                >
                  <a href={`tel:${request.phone}`} className="tabular-nums hover:text-[#344D55] hover:underline">
                    {request.phone}
                  </a>
                </InfoCell>

                <InfoCell
                  icon={MapPin}
                  label="Wilaya & adresse"
                  sub={hasLocation && request.wilaya ? request.address : undefined}
                >
                  <span title={[request.wilaya, request.address].filter(Boolean).join(', ')}>
                    {request.wilaya || request.address || <span className="font-normal text-[#8C6B4F]">—</span>}
                  </span>
                </InfoCell>

                <InfoCell icon={Building2} label="Type de bien">
                  {propertyLabel || <span className="font-normal text-[#8C6B4F]">—</span>}
                </InfoCell>
              </div>

              {expandedRequestIds.has(request._id) && <div className="space-y-6 p-5 sm:p-6">
                <section className="rounded-xl border border-[#E1E6E8] bg-transparent p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#17212D]">Mode de mesure</h3>
                    <span className={`text-xs font-bold ${request.status === 'visit_pending' ? 'text-[#344D55]' : 'text-[#345847]'}`}>
                      {request.status === 'visit_pending' ? 'Visite à organiser' : ({ known: 'Dimensions connues', unknown: 'Dimensions à confirmer', visit: 'Visite sur place' }[measurementMode] || 'Demande de devis')}
                    </span>
                  </div>
                  {measurementMode === 'known' && request.rooms?.length > 0 && (
                    <ul className="mt-3 divide-y divide-[#E1E6E8]/70 sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-x-8">
                      {request.rooms.map((room, index) => (
                          <li key={`${room.type}-${room.name}-${index}`} className="space-y-2 py-3 text-xs text-[#344D55] first:pt-0 sm:border-b sm:border-[#E1E6E8]/70">
                          <div>
                            <p className="font-bold text-[#17212D]">{room.name || room.type} <span className="font-semibold text-[#586970]">· {{ chambre: 'Chambre', salon: 'Salon', cuisine: 'Cuisine', 'salle-de-bain': 'Salle de bain', autre: 'Autre' }[room.type] || room.type}</span></p>
                            <p className="mt-1"><span className="font-semibold text-[#17212D]">Surface :</span> {room.surfaceSqm != null ? `${room.surfaceSqm} m²` : 'Surface à confirmer'}</p>
                          </div>
                          {room.services?.length > 0 && <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="font-semibold text-[#17212D]">Prestations souhaitées :</span><span className="font-semibold">{[
                            ['murs', 'Murs'],
                            ['plafond', 'Plafond'],
                            ['sol', 'Sol'],
                          ].filter(([service]) => room.services.includes(service)).map(([, label]) => label).join(' · ')}</span></p>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {measurementMode === 'unknown' && <p className="mt-3 text-sm text-[#344D55]"><strong>Pièces :</strong> {Object.entries(request.roomCounts || {}).filter(([, count]) => count > 0).map(([type, count]) => `${type === 'autre' ? (request.otherRoomType || 'Autres pièces') : ({ chambre: 'Chambre', salon: 'Salon', cuisine: 'Cuisine', 'salle-de-bain': 'Salle de bain' }[type] || type)} · ${count}`).join(' · ')}</p>}
                  {measurementMode !== 'known' && <p className="mt-3 text-sm font-bold text-[#8C6B4F]">Surface à confirmer · Devis à confirmer</p>}
                  {measurementMode === 'visit' && <p className="mt-2 text-sm text-[#344D55]">Disponibilités : {request.preferredAvailability || '—'}</p>}
                  {measurementMode !== 'known' && request.requestedServices?.length > 0 && <p className="mt-2 text-sm text-[#344D55]"><strong>Prestations souhaitées :</strong> {request.requestedServices.map((service) => ({ murs: 'Murs', plafond: 'Plafond', sol: 'Sol' })[service] || service).join(' · ')}</p>}
                  {request.photos?.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{request.photos.map((photo, index) => <a key={index} href={photo} target="_blank" rel="noreferrer"><img src={photo} alt={`Photo du projet ${index + 1}`} className="size-20 rounded-lg border border-[#E1E6E8] object-cover" /></a>)}</div>}
                </section>
                {/* Services souhaités */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-black">
                    Services souhaités
                  </h3>
                  <ul className="mt-2.5 flex flex-col gap-3">
                    {request.projectItems?.length > 0
                      ? request.projectItems.map((item) => (
                        <li key={`${item.categoryId}-${item.serviceId}`} className="space-y-2 rounded-xl border border-[#E4D3B8]/70 bg-[#FBF8F3] p-3">
                          <div className="flex flex-wrap gap-2">
                            <span className={mainServiceBadgeClass}>{item.categoryLabel}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className={finishBadgeClass}>{item.serviceName}</span>
                            {item.surfaceSqm != null && <span className={serviceDetailBadgeClass}>{item.surfaceSqm} m²</span>}
                            {item.roomCount != null && <span className={serviceDetailBadgeClass}>{item.roomCount} pièce{item.roomCount > 1 ? 's' : ''}</span>}
                          </div>
                        </li>
                      ))
                      : request.services.map((service) => (
                        <li key={service} className={mainServiceBadgeClass}>
                          {service}
                        </li>
                      ))}
                  </ul>
                </section>

                {/* Détails du projet */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8C6B4F]">
                    Détails du projet
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#344D55]">
                    {request.projectDetails || (
                      <span className="italic text-[#8C6B4F]">Aucun détail complémentaire.</span>
                    )}
                  </p>
                </section>
              </div>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Requests
