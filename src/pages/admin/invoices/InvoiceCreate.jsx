import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import { estimatorCategories } from '@/lib/estimatorCatalog'

const today = () => new Date().toISOString().slice(0, 10)
const money = (amount) => `${Number(amount || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DA`
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100
const newIdempotencyKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`

const parseServicePrice = (price) => {
  if (typeof price !== 'string') return null
  const amount = price.match(/([\d\s.,]+)\s*DA\b/i)?.[1]
  if (!amount) return null
  const value = Number(amount.replace(/\s/g, '').replace(',', '.'))
  if (!Number.isFinite(value) || value < 0) return null
  return { amount: value, unit: /DA\s*\/\s*m²/i.test(price) ? 'm²' : 'forfait' }
}

// Flat list of all services from the catalog
const catalog = estimatorCategories.flatMap((category) => category.finishes.map((service) => ({
  key: `${category.id}:${service.serviceId}`,
  id: service.serviceId,
  name: service.technicalName || service.name,
  categoryKey: category.id,
  categoryLabel: category.label,
  parsedPrice: Number.isFinite(service.rateDAperSqm)
    ? { amount: service.rateDAperSqm, unit: 'm²' }
    : parseServicePrice(service.price),
})))

const getSupplyLabel = (serviceType) => serviceType === 'installation-only' ? 'P' : 'F/P'

const formatServiceDescription = (categoryLabel, serviceName, serviceType) => {
  const serviceLabel = categoryLabel && serviceName
    ? `${categoryLabel} (${serviceName})`
    : categoryLabel || serviceName || 'Service'
  const supplyLabel = getSupplyLabel(serviceType)
  return supplyLabel ? `${serviceLabel} – ${supplyLabel}` : serviceLabel
}

const emptyItem = () => ({
  description: '',
  serviceId: null,
  categoryId: '',
  quantity: '1',
  unit: 'm²',
  unitPrice: '',
  // Fields kept so the existing API payload stays the same
  isCustom: true,
  quoteServiceId: '',
  pricingMode: 'standard',
  pricingMethod: 'simple',
  pricingType: 'unit',
  supplyMode: 'supply-and-installation',
  fixedTotal: '',
})

const lineTotal = (item) => round((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))

const InvoiceCreate = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const routeState = location.state || {}
  const requestId = String(routeState.requestId || searchParams.get('requestId') || '')
  const requestedClientId = String(routeState.clientId || searchParams.get('clientId') || '')

  const [clients, setClients] = useState([])
  const [request, setRequest] = useState(null)
  const [clientId, setClientId] = useState(requestedClientId)
  const [lineItems, setLineItems] = useState([emptyItem()])
  const [depositAmount, setDepositAmount] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const submitLock = useRef(false)
  const idempotencyKey = useRef(newIdempotencyKey())

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [clientResponse, requestResponse] = await Promise.all([
          apiFetch('/api/clients', {}, { authenticated: true }),
          requestId ? apiFetch('/api/requests', {}, { authenticated: true }) : Promise.resolve(null),
        ])
        if (clientResponse.status === 401 || requestResponse?.status === 401) {
          clearAuthToken()
          navigate('/login', { replace: true })
          return
        }
        const clientResult = await clientResponse.json()
        if (!clientResponse.ok) throw new Error(clientResult.message || 'Impossible de charger les clients.')

        let linkedRequest = null
        if (requestResponse) {
          const requestResult = await requestResponse.json()
          if (!requestResponse.ok) throw new Error(requestResult.message || 'Impossible de charger la demande.')
          linkedRequest = requestResult.requests?.find((entry) => String(entry._id) === requestId) || null
          if (!linkedRequest) throw new Error('Demande introuvable.')
        }
        if (!active) return

        setClients(clientResult.clients || [])
        setRequest(linkedRequest)
        setClientId(linkedRequest ? String(linkedRequest.client._id) : requestedClientId)

        // Pre-fill lines from the quote request
        if (linkedRequest) {
          const items = (linkedRequest.projectItems || []).map((entry) => {
            const service = catalog.find((c) => c.id === entry.serviceId && c.categoryKey === entry.categoryId)
            const hasSurface = entry.surfaceSqm != null && Number.isFinite(Number(entry.surfaceSqm))
            const quantity = hasSurface ? Number(entry.surfaceSqm) : Number(entry.roomCount) || 1
            const unitPrice = entry.subtotalDA != null
              ? Number((Number(entry.subtotalDA) / quantity).toFixed(2))
              : service?.parsedPrice?.amount ?? ''
            const categoryLabel = entry.categoryLabel || service?.categoryLabel || ''
            const serviceName = service?.name || entry.technicalName || entry.serviceName
            return {
              ...emptyItem(),
              description: formatServiceDescription(categoryLabel, serviceName, linkedRequest.serviceType),
              categoryId: categoryLabel,
              serviceId: service?.id || null,
              quoteServiceId: service?.key || '',
              isCustom: !service,
              quantity: String(quantity),
              unit: hasSurface ? 'm²' : service?.parsedPrice?.unit || 'forfait',
              unitPrice: unitPrice === '' ? '' : String(unitPrice),
            }
          })
          const fallback = (linkedRequest.services || []).map((description) => ({ ...emptyItem(), description }))
          setLineItems(items.length ? items : fallback.length ? fallback : [emptyItem()])
        }
      } catch (loadError) {
        if (active) setError(loadError.message || 'Impossible de joindre le serveur.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [navigate, requestId, requestedClientId])

  const totals = useMemo(() => {
    const subtotal = round(lineItems.reduce((sum, item) => sum + lineTotal(item), 0))
    const deposit = Number(depositAmount) || 0
    return { subtotal, deposit, balance: round(subtotal - deposit) }
  }, [lineItems, depositAmount])

  const updateItem = (index, changes) =>
    setLineItems((items) => items.map((item, i) => (i === index ? { ...item, ...changes } : item)))

  // Choosing a service fills name + price automatically
  const pickService = (index, serviceKey) => {
    if (!serviceKey) return
    if (serviceKey === 'custom') {
      updateItem(index, { serviceId: null, quoteServiceId: 'custom', isCustom: true, description: '', unitPrice: '' })
      return
    }
    const service = catalog.find((entry) => entry.key === serviceKey)
    if (!service) return
    updateItem(index, {
      description: formatServiceDescription(service.categoryLabel, service.name, request?.serviceType),
      categoryId: service.categoryLabel,
      serviceId: service.id,
      quoteServiceId: service.key,
      isCustom: false,
      unit: service.parsedPrice?.unit || 'forfait',
      unitPrice: service.parsedPrice ? String(service.parsedPrice.amount) : '',
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitLock.current) return
    if (!clientId || lineItems.some((item) => !item.description.trim() || Number(item.quantity) <= 0)) {
      setError('Choisissez un client et remplissez chaque service.')
      return
    }
    if (totals.subtotal < 1 || totals.deposit < 0 || totals.deposit > totals.subtotal) {
      setError('Le total doit être plus grand que 0 et l’avance ne peut pas dépasser le total.')
      return
    }
    submitLock.current = true
    setError('')
    setIsSaving(true)
    try {
      const response = await apiFetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey.current },
        body: JSON.stringify({
          clientId,
          issueDate: today(),
          dueDate: null,
          lineItems,
          paymentNotes: '',
          depositAmount: totals.deposit,
          requestId: requestId || null,
        }),
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de créer la facture.')
      navigate('/admin/invoices', { replace: true, state: { invoiceCreated: result.invoice.invoiceNumber } })
    } catch (saveError) {
      setError(saveError.message || 'Impossible de joindre le serveur.')
    } finally {
      submitLock.current = false
      setIsSaving(false)
    }
  }

  const field = 'mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#001B48] focus:outline-none focus:ring-2 focus:ring-[#001B48]/15'
  const label = 'block text-sm font-medium text-slate-700'

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10 text-slate-900">
      <Link to="/admin/invoices" className="inline-flex items-center gap-2 text-sm font-semibold text-[#001B48]">
        <ArrowLeft size={16} />Retour
      </Link>
      <h1 className="text-3xl font-bold text-[#001B48]">Nouvelle facture</h1>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {isLoading ? (
        <p role="status" className="p-8 text-sm">Chargement…</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Client */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <label className={label}>
              Client
              <select required value={clientId} onChange={(e) => setClientId(e.target.value)} disabled={Boolean(requestId)} className={field}>
                <option value="">Choisir un client…</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>{client.firstName} {client.lastName} — {client.phone}</option>
                ))}
              </select>
            </label>
          </section>

          {/* Services */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-bold text-[#001B48]">Services</h2>

            {lineItems.map((item, index) => (
              <div key={index} className="space-y-3 rounded-xl bg-slate-50 p-4">
                <div className="flex items-end gap-2">
                  <label className={`${label} flex-1`}>
                    Service
                    {item.isCustom ? (
                      <input
                        required
                        maxLength={5000}
                        value={item.description}
                        onChange={(e) => updateItem(index, { description: e.target.value })}
                        placeholder="Écrivez le nom du service"
                        className={field}
                      />
                    ) : (
                      <select value={item.quoteServiceId} onChange={(e) => pickService(index, e.target.value)} className={field}>
                        <option value="">Choisir…</option>
                        {estimatorCategories.map((category) => (
                          <optgroup key={category.id} label={category.label}>
                            {category.finishes.map((service) => (
                              <option key={`${category.id}:${service.serviceId}`} value={`${category.id}:${service.serviceId}`}>
                                {formatServiceDescription(category.label, service.technicalName || service.name, request?.serviceType)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                        <option value="custom">Autre (écrire le nom)</option>
                      </select>
                    )}
                  </label>
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      aria-label="Supprimer ce service"
                      onClick={() => setLineItems((items) => items.filter((_, i) => i !== index))}
                      className="h-11 rounded-lg px-3 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <label className={label}>
                    Quantité ({item.unit})
                    <input required type="number" min="0.01" step="any" value={item.quantity} onChange={(e) => updateItem(index, { quantity: e.target.value })} className={field} />
                  </label>
                  <label className={label}>
                    Prix par unité
                    <input required type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(index, { unitPrice: e.target.value })} className={field} />
                  </label>
                  <div className={label}>
                    Total
                    <p className="mt-1 flex h-11 items-center font-bold text-[#001B48]">{money(lineTotal(item))}</p>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setLineItems((items) => [...items, emptyItem()])}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#001B48] px-4 text-sm font-semibold text-[#001B48] hover:bg-slate-50"
            >
              <Plus size={16} />Ajouter un service
            </button>
          </section>

          {/* Total + deposit */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <label className={label}>
              Avance déjà payée (si aucune, laissez vide)
              <input type="number" min="0" max={totals.subtotal} step="0.01" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className={field} />
            </label>
            <div className="space-y-1 border-t border-slate-200 pt-3 text-sm">
              <p className="flex justify-between text-base font-bold text-[#001B48]"><span>Total</span><span>{money(totals.subtotal)}</span></p>
              {totals.deposit > 0 && <p className="flex justify-between"><span>Reste à payer</span><strong>{money(totals.balance)}</strong></p>}
            </div>
          </section>

          <button
            type="submit"
            disabled={isSaving || Boolean(requestId && !request)}
            className="h-12 w-full rounded-lg bg-[#001B48] text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? 'Enregistrement…' : 'Enregistrer la facture'}
          </button>
        </form>
      )}
    </div>
  )
}

export default InvoiceCreate