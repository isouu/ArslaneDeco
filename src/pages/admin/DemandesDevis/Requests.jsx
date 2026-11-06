import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Inbox,
  LoaderCircle,
  MapPin,
  Phone,
  Ruler,
  Search,
} from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import { propertyTypes } from '@/lib/estimatorCatalog'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
  navy = #001B48 | deep = #02457A | blue = #018ABE | sky = #97CADB | mist = #D6E8EE
*/

const formatDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))

const identityTints = [
  { backgroundColor: '#001B48', color: '#FFFFFF' },
  { backgroundColor: '#02457A', color: '#FFFFFF' },
  { backgroundColor: '#018ABE', color: '#FFFFFF' },
]
const identityTint = (seed = '') => {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 997
  return identityTints[hash % identityTints.length]
}

const getInitials = (firstName = '', lastName = '') =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?'

const roomLabels = {
  chambre: 'Chambre',
  salon: 'Salon',
  cuisine: 'Cuisine',
  'salle-de-bain': 'Salle de bain',
  autre: 'Autre',
}

const IconDisc = ({ icon: Icon }) => (
  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D6E8EE] text-[#02457A] ring-1 ring-[#97CADB] transition-transform duration-200 group-hover:scale-105">
    <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
  </span>
)

const InfoCell = ({ icon, label, sub, action, children }) => (
  <div className="group flex min-w-0 items-center gap-3.5 p-4 transition-colors hover:bg-[#D6E8EE]/40">
    <IconDisc icon={icon} />
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#018ABE]">{label}</p>
      <div className="truncate text-sm font-semibold text-[#001B48]">{children}</div>
      {sub && <p className="mt-0.5 truncate text-xs text-[#02457A]">{sub}</p>}
    </div>
    {action}
  </div>
)

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE]'
const mainServiceBadgeClass =
  'inline-flex items-center rounded-full bg-[#02457A] px-3.5 py-1.5 text-xs font-semibold leading-5 text-white shadow-sm'
const finishBadgeClass =
  'inline-flex items-center rounded-xl border border-[#97CADB] bg-[#D6E8EE] px-3 py-1.5 text-xs font-semibold leading-5 text-[#001B48]'
const serviceDetailBadgeClass =
  'inline-flex items-center rounded-xl border border-[#97CADB]/70 bg-white px-3 py-1.5 text-xs font-medium leading-5 text-[#02457A]'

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
    <div className="mx-auto max-w-6xl space-y-6 text-[#001B48]">
      {/* En-tête */}
      <header className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-br from-[#001B48] via-[#02457A] to-[#018ABE] p-6 text-white shadow-lg shadow-[#001B48]/20 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Demandes de devis</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#D6E8EE]">
            Retrouvez les coordonnées et les besoins de vos clients au même endroit.
          </p>
        </div>
        {!isLoading && !error && (
          <div className="inline-flex items-center gap-3.5 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur-md">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#97CADB] text-[#001B48]">
              <Inbox size={22} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-2xl font-black leading-tight">{requests.length}</span>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#D6E8EE]">
                demande{requests.length > 1 ? 's' : ''} reçue{requests.length > 1 ? 's' : ''}
              </span>
            </span>
          </div>
        )}
      </header>

      {/* Recherche */}
      {!isLoading && requests.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block w-full sm:max-w-md">
            <span className="sr-only">Rechercher une demande</span>
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#018ABE]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nom, téléphone, wilaya..."
              className={`h-12 w-full rounded-full border border-[#97CADB] bg-white pl-11 pr-4 text-sm text-[#001B48] shadow-sm transition-colors placeholder:text-[#02457A]/60 hover:border-[#018ABE] focus:border-[#018ABE] focus:outline-none focus:ring-4 focus:ring-[#018ABE]/15 ${focusRing}`}
            />
          </label>
          <span className="text-sm font-medium text-[#02457A]" aria-live="polite">
            Affichage de <span className="font-bold text-[#001B48]">{countLabel}</span>
          </span>
        </div>
      )}

      {/* États */}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}
      {isLoading && (
        <div role="status" className="flex flex-col items-center rounded-2xl border border-[#D6E8EE] bg-white px-6 py-14 text-center text-sm font-medium text-[#02457A] shadow-sm">
          <LoaderCircle size={24} className="mb-3 animate-spin text-[#018ABE]" aria-hidden="true" />
          Chargement des demandes…
        </div>
      )}
      {!isLoading && !error && requests.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#97CADB] bg-white px-6 py-14 text-center text-sm text-[#02457A] shadow-sm">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D6E8EE] text-[#02457A]"><Inbox size={22} aria-hidden="true" /></span>
          <h2 className="text-base font-semibold text-[#001B48]">Aucune demande pour le moment</h2>
        </div>
      )}
      {!isLoading && requests.length > 0 && visibleRequests.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#97CADB] bg-white px-6 py-12 text-center text-sm text-[#02457A] shadow-sm">
          <Search size={22} className="mb-3 text-[#018ABE]" aria-hidden="true" />
          Aucune demande ne correspond à « <span className="font-semibold text-[#001B48]">{query.trim()}</span> ».
        </div>
      )}

      {/* Liste */}
      <ul className="space-y-5">
        {visibleRequests.map((request) => {
          const client = request.client
          const clientName = `${request.firstName} ${request.lastName}`
          const propertyLabel =
            propertyTypes.find((item) => item.value === request.propertyType)?.label || request.propertyType
          const hasLocation = Boolean(request.wilaya || request.address)
          const measurementMode = request.measurementMode || (request.projectItems?.length ? 'known' : 'unknown')
          const isExpanded = expandedRequestIds.has(request._id)

          return (
            <li
              key={request._id}
              className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-[#001B48]/10 ${
                request.isRead ? 'border-[#D6E8EE] hover:border-[#97CADB]' : 'border-[#018ABE]/60 ring-1 ring-[#018ABE]/20'
              }`}
            >
              {/* En-tête de la carte */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6E8EE] bg-gradient-to-r from-[#D6E8EE]/60 to-white p-5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    style={identityTint(clientName)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-md ring-2 ring-white"
                  >
                    {getInitials(request.firstName, request.lastName)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold tracking-tight text-[#001B48] sm:text-lg">{clientName}</h2>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-[#02457A]">
                      <CalendarClock size={13} strokeWidth={1.8} className="text-[#018ABE]" aria-hidden="true" />
                      {formatDate(request.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {request.status === 'visit_pending' && (
                    <span className="rounded-full bg-[#02457A] px-3 py-1.5 text-xs font-bold text-white">Visite à organiser</span>
                  )}
                  {!request.isRead && (
                    <span className="rounded-full bg-[#018ABE] px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                      Nouvelle
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleRequest(request)}
                    disabled={markingReadId === request._id}
                    aria-expanded={isExpanded}
                    className={`inline-flex h-10 items-center gap-2 rounded-xl border border-[#97CADB] bg-white px-3.5 text-xs font-semibold text-[#001B48] transition hover:border-[#018ABE] hover:bg-[#D6E8EE] disabled:opacity-60 ${focusRing}`}
                  >
                    {markingReadId === request._id ? 'Ouverture…' : isExpanded ? 'Fermer' : 'Ouvrir'}
                    {isExpanded ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                  </button>
                  <Link
                    to={`/admin/invoices/new?clientId=${encodeURIComponent(client?._id ? String(client._id) : '')}&requestId=${encodeURIComponent(request._id)}`}
                    state={{
                      clientId: client?._id ? String(client._id) : '',
                      description: request.services.join('\n'),
                      requestId: request._id,
                      projectItems: request.projectItems || [],
                    }}
                    className={`inline-flex h-10 items-center justify-center rounded-xl bg-[#001B48] px-5 text-xs font-semibold tracking-wide text-white shadow-sm transition-all hover:bg-[#02457A] hover:shadow-md active:scale-[0.98] ${focusRing}`}
                  >
                    Créer une facture
                  </Link>
                </div>

                {request.potentialDuplicate && (
                  <div className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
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
              </div>

              {/* Téléphone · Adresse · Bien */}
              <div className="grid divide-y divide-[#D6E8EE] border-b border-[#D6E8EE] md:grid-cols-3 md:divide-x md:divide-y-0">
                <InfoCell
                  icon={Phone}
                  label="Téléphone"
                  action={
                    <button
                      type="button"
                      onClick={() => copyPhone(request.phone)}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#97CADB] bg-white px-2.5 text-xs font-medium text-[#02457A] transition-colors hover:bg-[#D6E8EE] ${focusRing}`}
                      aria-label={`Copier le numéro ${request.phone}`}
                    >
                      {copiedPhone === request.phone ? (
                        <Check size={15} className="text-[#018ABE]" aria-hidden="true" />
                      ) : (
                        <Copy size={14} aria-hidden="true" />
                      )}
                      {copiedPhone === request.phone ? 'Copié' : 'Copier'}
                    </button>
                  }
                >
                  <a href={`tel:${request.phone}`} className="tabular-nums hover:text-[#018ABE] hover:underline">
                    {request.phone}
                  </a>
                </InfoCell>

                <InfoCell
                  icon={MapPin}
                  label="Wilaya & adresse"
                  sub={hasLocation && request.wilaya ? request.address : undefined}
                >
                  <span title={[request.wilaya, request.address].filter(Boolean).join(', ')}>
                    {request.wilaya || request.address || <span className="font-normal text-[#02457A]/60">—</span>}
                  </span>
                </InfoCell>

                <InfoCell icon={Building2} label="Type de bien">
                  {propertyLabel || <span className="font-normal text-[#02457A]/60">—</span>}
                </InfoCell>
              </div>

              {isExpanded && (
                <div className="space-y-6 bg-[#D6E8EE]/20 p-5 sm:p-6">
                  {/* Mode de mesure */}
                  <section className="rounded-xl border border-[#97CADB]/60 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-2 text-sm font-bold text-[#001B48]">
                        <Ruler size={16} className="text-[#018ABE]" aria-hidden="true" />
                        Mode de mesure
                      </h3>
                      <span className="rounded-full bg-[#D6E8EE] px-3 py-1 text-xs font-bold text-[#02457A]">
                        {request.status === 'visit_pending'
                          ? 'Visite à organiser'
                          : ({ known: 'Dimensions connues', unknown: 'Dimensions à confirmer', visit: 'Visite sur place' }[measurementMode] || 'Demande de devis')}
                      </span>
                    </div>

                    {measurementMode === 'known' && request.rooms?.length > 0 && (
                      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                        {request.rooms.map((room, index) => (
                          <li
                            key={`${room.type}-${room.name}-${index}`}
                            className="rounded-xl border border-[#D6E8EE] bg-[#D6E8EE]/30 p-3 text-xs text-[#02457A]"
                          >
                            <p className="font-bold text-[#001B48]">
                              {room.name || room.type}{' '}
                              <span className="font-semibold text-[#018ABE]">· {roomLabels[room.type] || room.type}</span>
                            </p>
                            <p className="mt-1">
                              <span className="font-semibold text-[#001B48]">Surface :</span>{' '}
                              {room.surfaceSqm != null ? `${room.surfaceSqm} m²` : 'Surface à confirmer'}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}

                    {measurementMode === 'unknown' && (
                      <p className="mt-3 text-sm text-[#02457A]">
                        <strong className="text-[#001B48]">Pièces :</strong>{' '}
                        {Object.entries(request.roomCounts || {})
                          .filter(([, count]) => count > 0)
                          .map(([type, count]) => `${type === 'autre' ? (request.otherRoomType || 'Autres pièces') : (roomLabels[type] || type)} · ${count}`)
                          .join(' · ')}
                      </p>
                    )}

                    {measurementMode !== 'known' && (
                      <p className="mt-3 text-sm font-bold text-[#018ABE]">Surface à confirmer · Devis à confirmer</p>
                    )}
                    {measurementMode === 'visit' && (
                      <p className="mt-2 text-sm text-[#02457A]">Disponibilités : {request.preferredAvailability || '—'}</p>
                    )}

                    {request.photos?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        {request.photos.map((photo, index) => (
                          <a key={index} href={photo} target="_blank" rel="noreferrer">
                            <img
                              src={photo}
                              alt={`Photo du projet ${index + 1}`}
                              className="size-20 rounded-lg border border-[#97CADB] object-cover transition hover:scale-105"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Services souhaités (catégories + finitions) */}
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#018ABE]">
                      Services souhaités
                    </h3>
                    <ul className="mt-2.5 flex flex-col gap-3">
                      {request.projectItems?.length > 0
                        ? request.projectItems.map((item) => (
                          <li key={`${item.categoryId}-${item.serviceId}`} className="space-y-2 rounded-xl border border-[#97CADB]/60 bg-white p-3 shadow-sm">
                            <div className="flex flex-wrap gap-2">
                              <span className={mainServiceBadgeClass}>{item.categoryLabel}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <span className={finishBadgeClass}>{item.serviceName}</span>
                              {item.surfaceSqm != null && <span className={serviceDetailBadgeClass}>{item.surfaceSqm} m²</span>}
                              {item.roomCount != null && (
                                <span className={serviceDetailBadgeClass}>
                                  {item.roomCount} pièce{item.roomCount > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </li>
                        ))
                        : request.services.map((service) => (
                          <li key={service}>
                            <span className={mainServiceBadgeClass}>{service}</span>
                          </li>
                        ))}
                    </ul>
                  </section>

                  {/* Détails du projet */}
                  <section>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#018ABE]">
                      Détails du projet
                    </h3>
                    <p className="mt-2 whitespace-pre-line rounded-xl border border-[#D6E8EE] bg-white p-4 text-sm leading-relaxed text-[#02457A]">
                      {request.projectDetails || (
                        <span className="italic text-[#02457A]/60">Aucun détail complémentaire.</span>
                      )}
                    </p>
                  </section>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Requests