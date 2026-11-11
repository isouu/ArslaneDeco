import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Inbox,
  LoaderCircle,
  Search,
} from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import { propertyTypes } from '@/lib/estimatorCatalog'


const formatDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))

const roomLabels = {
  chambre: 'Chambre',
  salon: 'Salon',
  cuisine: 'Cuisine',
  'salle-de-bain': 'Salle de bain',
  autre: 'Autre',
}

const includedServiceIds = ['fourniture', 'preparation-murs']

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE]'

const Field = ({ label, children }) => (
  <div className="min-w-0">
    <p className="text-xs text-slate-500">{label}</p>
    <div className="mt-0.5 truncate text-sm font-semibold text-slate-900">{children}</div>
  </div>
)

const Empty = () => <span className="font-normal text-slate-400">—</span>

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
      setRequests((current) => current.map((item) => (item._id === request._id ? result.request : item)))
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
      const response = await apiFetch(
        `/api/requests/${requestId}/duplicate-review`,
        { method: 'PATCH' },
        { authenticated: true },
      )
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de mettre à jour le signalement.')
      setRequests((current) => current.map((request) => (request._id === requestId ? result.request : request)))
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
      setRequests((current) => current.map((request) => (request._id === incoming._id ? incoming : request)))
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

  const unreadCount = requests.filter((request) => !request.isRead).length
  const countLabel = `${visibleRequests.length} demande${visibleRequests.length > 1 ? 's' : ''}`

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-slate-900">
      {/* En-tête */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#001B48]">Demandes de devis</h1>
          {!isLoading && !error && requests.length > 0 && (
            <p className="mt-1 text-sm text-slate-600">
              {requests.length} au total
              {unreadCount > 0 && (
                <>
                  {' · '}
                  <span className="font-semibold text-[#018ABE]">
                    {unreadCount} nouvelle{unreadCount > 1 ? 's' : ''}
                  </span>
                </>
              )}
            </p>
          )}
        </div>

        {!isLoading && requests.length > 0 && (
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Rechercher une demande</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nom, téléphone, wilaya…"
              className={`h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm placeholder:text-slate-400 hover:border-slate-400 focus:border-[#018ABE] focus:outline-none focus:ring-2 focus:ring-[#018ABE]/20 ${focusRing}`}
            />
          </label>
        )}
      </header>

      {query.trim() && visibleRequests.length > 0 && (
        <p className="text-sm text-slate-600" aria-live="polite">
          {countLabel} trouvée{visibleRequests.length > 1 ? 's' : ''}
        </p>
      )}

      {/* États */}
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}
      {isLoading && (
        <div role="status" className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-600">
          <LoaderCircle size={22} className="mb-3 animate-spin text-slate-400" aria-hidden="true" />
          Chargement des demandes…
        </div>
      )}
      {!isLoading && !error && requests.length === 0 && (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Inbox size={24} className="mb-3 text-slate-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">Aucune demande pour le moment</h2>
          <p className="mt-1 text-sm text-slate-600">Les nouvelles demandes de devis apparaîtront ici.</p>
        </div>
      )}
      {!isLoading && requests.length > 0 && visibleRequests.length === 0 && (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
          <Search size={22} className="mb-3 text-slate-400" aria-hidden="true" />
          Aucune demande ne correspond à « <span className="font-semibold text-slate-900">{query.trim()}</span> ».
        </div>
      )}

      {/* Liste */}
      <ul className="space-y-4">
        {visibleRequests.map((request) => {
          const client = request.client
          const clientName = `${request.firstName} ${request.lastName}`
          const clientInitials = `${request.firstName?.trim().charAt(0) || ''}${request.lastName?.trim().charAt(0) || ''}`.toLocaleUpperCase('fr-FR')
          const frenchPropertyTypes = {
            villa: 'Villa',
            appartement: 'Appartement',
            'local-commercial': 'Local commercial',
            bureau: 'Bureau',
          }
          const propertyLabel =
            frenchPropertyTypes[request.propertyType] ||
            propertyTypes.find((item) => item.value === request.propertyType)?.label ||
            request.propertyType
          const measurementMode = request.measurementMode || (request.projectItems?.length ? 'known' : 'unknown')
          const isVisitPending = request.status === 'visit_pending'
          const isExpanded = expandedRequestIds.has(request._id)

          const projectItems = request.projectItems || []
          const visibleProjectItems = projectItems.filter((item) => item.serviceId !== 'fourniture')
          const legacyServices = (request.services || []).filter((service) => !/fourniture\s+et\s+pose/i.test(service))
          const projectItemGroups = [
            ...visibleProjectItems
              .reduce((groups, item) => {
                const categoryKey = item.categoryId || item.categoryLabel || 'other'
                const group = groups.get(categoryKey)
                if (group) {
                  group.items.push(item)
                } else {
                  groups.set(categoryKey, {
                    key: categoryKey,
                    label: item.categoryLabel || item.categoryId || 'Autres services',
                    items: [item],
                  })
                }
                return groups
              }, new Map())
              .values(),
          ].map((group) => {
            const sharedValue = (key) => {
              const value = group.items[0][key]
              return value != null && group.items.every((item) => item[key] === value) ? value : null
            }
            return {
              ...group,
              sharedSurfaceSqm: sharedValue('surfaceSqm'),
              sharedRoomCount: sharedValue('roomCount'),
            }
          })

          return (
            <li
              key={request._id}
              className={`overflow-hidden rounded-xl border bg-white shadow-sm ${
                request.isRead ? 'border-slate-200' : 'border-slate-200 border-l-4 border-l-[#018ABE]'
              }`}
            >
              {/* Ligne principale : qui, quand, statut, actions */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-11 shrink-0 place-items-center rounded-full border border-[#97CADB] bg-[#D6E8EE] text-sm font-bold text-[#001B48]"
                  >
                    {clientInitials || '—'}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-bold text-[#001B48]">{clientName}</h2>
                      {!request.isRead && (
                        <span className="rounded-md bg-[#018ABE] px-2 py-0.5 text-xs font-semibold text-white">
                          Nouvelle
                        </span>
                      )}
                      {isVisitPending && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          Visite à organiser
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{formatDate(request.createdAt)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRequest(request)}
                    disabled={markingReadId === request._id}
                    aria-expanded={isExpanded}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 ${focusRing}`}
                  >
                    {markingReadId === request._id ? 'Ouverture…' : isExpanded ? 'Masquer' : 'Voir le détail'}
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
                    className={`inline-flex h-10 items-center justify-center rounded-lg bg-[#001B48] px-4 text-sm font-semibold text-white hover:bg-[#02457A] ${focusRing}`}
                  >
                    Créer une facture
                  </Link>
                </div>
              </div>

              {/* Doublon potentiel */}
              {request.potentialDuplicate && (
                <div className="mx-4 mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 sm:mx-5">
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span className="font-medium">
                    Doublon potentiel ({request.duplicateAttemptCount || 1} signalement
                    {(request.duplicateAttemptCount || 1) > 1 ? 's' : ''})
                  </span>
                  <button
                    type="button"
                    disabled={reviewingDuplicateId === request._id}
                    onClick={() => markDuplicateReviewed(request._id)}
                    className={`ml-auto rounded-md bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 ${focusRing}`}
                  >
                    {reviewingDuplicateId === request._id ? 'Vérification…' : 'Marquer comme vérifiée'}
                  </button>
                </div>
              )}

              {/* Infos clés : téléphone, lieu, bien */}
              <div className="grid gap-4 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:px-5 md:grid-cols-3">
                <Field label="Téléphone">
                  <span className="flex items-center gap-2">
                    <a href={`tel:${request.phone}`} className="tabular-nums hover:text-[#018ABE] hover:underline">
                      {request.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyPhone(request.phone)}
                      aria-label={`Copier le numéro ${request.phone}`}
                      className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-100 ${focusRing}`}
                    >
                      {copiedPhone === request.phone ? (
                        <Check size={13} className="text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy size={13} aria-hidden="true" />
                      )}
                      {copiedPhone === request.phone ? 'Copié' : 'Copier'}
                    </button>
                  </span>
                </Field>

                <Field label="Lieu">
                  <span title={[request.wilaya, request.address].filter(Boolean).join(', ')}>
                    {[request.wilaya, request.address].filter(Boolean).join(' · ') || <Empty />}
                  </span>
                </Field>

                <Field label="Type de bien">{propertyLabel || <Empty />}</Field>
              </div>

              {/* Détail */}
              {isExpanded && (
                <div className="space-y-6 border-t border-slate-200 p-4 sm:p-5">
                  {/* Services souhaités */}
                  <section>
                    <h3 className="text-sm font-bold text-[#001B48]">Services souhaités</h3>
                    <p className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#97CADB] bg-[#D6E8EE] px-3 py-2 text-sm text-[#001B48]">
                      <span className="font-bold">Type de prestation :</span>
                      <span className="font-bold">{request.serviceType === 'installation-only' ? 'Pose uniquement' : 'Fourniture et pose'}</span>
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {visibleProjectItems.length > 0
                        ? projectItemGroups.map((group) => (
                            <div key={group.key} className="rounded-lg border border-slate-200 p-3">
                              <h4 className="inline-flex items-center rounded-full bg-[#02457A] px-3.5 py-1.5 text-xs font-semibold leading-5 text-white shadow-sm">
                                {group.label}
                              </h4>
                              {(group.sharedSurfaceSqm != null || group.sharedRoomCount != null) && (
                                <p className="mt-0.5 text-xs font-medium text-slate-600">
                                  {group.sharedSurfaceSqm != null && `${group.sharedSurfaceSqm} m²`}
                                  {group.sharedSurfaceSqm != null && group.sharedRoomCount != null && ' · '}
                                  {group.sharedRoomCount != null &&
                                    `${group.sharedRoomCount} pièce${group.sharedRoomCount > 1 ? 's' : ''}`}
                                </p>
                              )}
                              <ul className="mt-2 space-y-1.5">
                                {[...group.items]
                                  .sort(
                                    (a, b) =>
                                      Number(includedServiceIds.includes(a.serviceId)) -
                                      Number(includedServiceIds.includes(b.serviceId)),
                                  )
                                  .map((item, index) => {
                                    const isIncluded = includedServiceIds.includes(item.serviceId)
                                    const showSurface =
                                      item.surfaceSqm != null && item.surfaceSqm !== group.sharedSurfaceSqm
                                    const showRooms =
                                      item.roomCount != null && item.roomCount !== group.sharedRoomCount
                                    return (
                                      <li
                                        key={`${item.serviceId || item.serviceName}-${index}`}
                                        className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"
                                      >
                                        <span
                                          className={
                                            isIncluded
                                              ? 'text-slate-500'
                                              : 'rounded-md border border-[#97CADB] bg-[#D6E8EE] px-2 py-0.5 font-semibold text-[#001B48]'
                                          }
                                        >
                                          {item.technicalName || item.serviceName}
                                          {isIncluded && ' (inclus)'}
                                          {item.assignedRooms?.length > 0 && (
                                            <span className="mt-1 block font-normal text-slate-600">
                                              {item.assignedRooms.map((room) => (
                                                <span key={room.roomId} className="mr-2 inline-block">
                                                  {room.name} ({room.surfaceSqm != null ? `${room.surfaceSqm} m²` : 'À confirmer'})
                                                </span>
                                              ))}
                                            </span>
                                          )}
                                        </span>
                                        {(showSurface || showRooms) && (
                                          <span className="text-xs text-slate-600">
                                            {showSurface && `${item.surfaceSqm} m²`}
                                            {showSurface && showRooms && ' · '}
                                            {showRooms && `${item.roomCount} pièce${item.roomCount > 1 ? 's' : ''}`}
                                          </span>
                                        )}
                                      </li>
                                    )
                                  })}
                              </ul>
                            </div>
                          ))
                        : legacyServices.map((service) => (
                            <div key={service} className="rounded-lg border border-slate-200 p-3 font-medium text-slate-900">
                              {service}
                            </div>
                          ))}
                    </div>
                  </section>

                  {/* Dimensions / pièces */}
                  <section>
                    <h3 className="text-sm font-bold text-[#001B48]">
                      {{ known: 'Dimensions', unknown: 'Pièces', visit: 'Visite sur place' }[measurementMode] || 'Dimensions'}
                    </h3>

                    {measurementMode === 'known' && request.rooms?.length > 0 && (
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {request.rooms.map((room, index) => (
                          <li
                            key={`${room.type}-${room.name}-${index}`}
                            className="flex items-baseline justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          >
                            <span className="font-medium text-slate-900">
                              {room.name || roomLabels[room.type] || room.type}
                              {room.name && (
                                <span className="font-normal text-slate-500"> ({roomLabels[room.type] || room.type})</span>
                              )}
                            </span>
                            <span className="shrink-0 tabular-nums text-slate-700">
                              {room.surfaceSqm != null ? `${room.surfaceSqm} m²` : 'À confirmer'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {measurementMode === 'unknown' && (
                      <p className="mt-2 text-sm text-slate-700">
                        {Object.entries(request.roomCounts || {})
                          .filter(([, count]) => count > 0)
                          .map(
                            ([type, count]) =>
                              `${count} ${type === 'autre' ? request.otherRoomType || 'autre(s)' : (roomLabels[type] || type).toLowerCase()}`,
                          )
                          .join(', ') || <Empty />}
                      </p>
                    )}

                    {measurementMode === 'visit' && (
                      <p className="mt-2 text-sm text-slate-700">
                        <span className="text-slate-500">Disponibilités :</span> {request.preferredAvailability || '—'}
                      </p>
                    )}

                    {measurementMode !== 'known' && (
                      <p className="mt-2 inline-block rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900">
                        Surface à confirmer
                      </p>
                    )}

                    {request.photos?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {request.photos.map((photo, index) => (
                          <a key={index} href={photo} target="_blank" rel="noreferrer" className={focusRing}>
                            <img
                              src={photo}
                              alt={`Photo du projet ${index + 1}`}
                              className="size-20 rounded-lg border border-slate-200 object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Détails du projet */}
                  {request.projectDetails && (
                    <section>
                      <h3 className="text-sm font-bold text-[#001B48]">Message du client</h3>
                      <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-800">
                        {request.projectDetails}
                      </p>
                    </section>
                  )}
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