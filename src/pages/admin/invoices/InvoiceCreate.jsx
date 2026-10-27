import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, Plus, Trash2, X } from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import { estimatorCategories } from '@/lib/estimatorCatalog'
import { quoteServiceGroups } from '@/lib/quoteServices'

const today = () => new Date().toISOString().slice(0, 10)
const money = (amount) => `${Number(amount || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DA`
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100
const newIdempotencyKey = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`
const parseServicePrice = (price) => {
  if (typeof price !== 'string') return null
  const amount = price.match(/([\d\s.,]+)\s*DA\b/i)?.[1]
  if (!amount) return null
  const value = Number(amount.replace(/\s/g, '').replace(',', '.'))
  if (!Number.isFinite(value) || value < 0) return null
  return {
    amount: value,
    unit: /DA\s*\/\s*m²/i.test(price) ? 'm²' : 'À vérifier',
  }
}
const catalog = quoteServiceGroups.flatMap((group) => group.services.map((service) => ({
  ...service,
  categoryId: group.label,
  categoryLabel: group.label,
  parsedPrice: parseServicePrice(service.price),
})))
const invoiceCatalogServiceIds = new Set(estimatorCategories.flatMap((category) => category.finishes.map((service) => service.serviceId)))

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
  const [showNewClient, setShowNewClient] = useState(false)
  const [newClient, setNewClient] = useState({ firstName: '', lastName: '', phone: '', address: '' })
  const [lineItems, setLineItems] = useState([{ description: '', quantity: '1', unit: 'forfait', unitPrice: '', discountPercentage: '0', isCustom: true }])
  const [issueDate, setIssueDate] = useState(today)
  const [dueDate, setDueDate] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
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
          if (!linkedRequest) throw new Error('La demande de devis associée est introuvable.')
          const linkedClientId = String(linkedRequest.client?._id || '')
          if (!linkedClientId || (requestedClientId && requestedClientId !== linkedClientId)) throw new Error('Le client ne correspond pas à la demande de devis.')
        }
        if (!active) return
        setClients(clientResult.clients || [])
        setRequest(linkedRequest)
        const prefillClientId = linkedRequest ? String(linkedRequest.client._id) : requestedClientId
        setClientId(prefillClientId)
        if (linkedRequest) {
          const items = (linkedRequest.projectItems || []).map((entry) => {
            const service = catalog.find((candidate) => candidate.id === entry.serviceId)
            const hasSurface = entry.surfaceSqm != null && Number.isFinite(Number(entry.surfaceSqm))
            const hasRoomCount = entry.roomCount != null && Number.isFinite(Number(entry.roomCount))
            const quantity = hasSurface ? Number(entry.surfaceSqm) : Number(entry.roomCount) || 1
            const unitPrice = entry.subtotalDA != null
              ? Number((Number(entry.subtotalDA) / quantity).toFixed(2))
              : service?.parsedPrice?.amount ?? ''
            return {
              description: `${entry.serviceName || service?.displayName || service?.name || 'Prestation'}${hasSurface && hasRoomCount ? ` (${entry.roomCount} pièce${Number(entry.roomCount) > 1 ? 's' : ''})` : ''}`,
              categoryId: service?.categoryId || entry.categoryId || '',
              quoteServiceId: service?.id || '',
              serviceId: service && invoiceCatalogServiceIds.has(service.id) ? service.id : null,
              isCustom: !service || !invoiceCatalogServiceIds.has(service.id),
              quantity: String(quantity),
              unit: entry.subtotalDA != null && hasSurface
                ? 'm²'
                : service?.parsedPrice?.unit || (hasSurface ? 'm²' : hasRoomCount ? 'pièce' : 'forfait'),
              unitPrice: unitPrice === '' ? '' : String(unitPrice),
              discountPercentage: '0',
            }
          })
          const fallbackDescriptions = (linkedRequest.services || []).map((description) => ({ description, quantity: '1', unit: 'forfait', unitPrice: '', discountPercentage: '0', isCustom: true }))
          setLineItems(items.length ? items : fallbackDescriptions.length ? fallbackDescriptions : [{ description: '', quantity: '1', unit: 'forfait', unitPrice: '', discountPercentage: '0', isCustom: true }])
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
    const rows = lineItems.map((item) => {
      const lineSubtotal = round((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))
      const discountAmount = round(lineSubtotal * (Number(item.discountPercentage) || 0) / 100)
      return { lineSubtotal, discountAmount, lineTotal: round(lineSubtotal - discountAmount) }
    })
    const subtotal = round(rows.reduce((sum, row) => sum + row.lineSubtotal, 0))
    const discountTotal = round(rows.reduce((sum, row) => sum + row.discountAmount, 0))
    return { rows, subtotal, discountTotal, total: round(subtotal - discountTotal) }
  }, [lineItems])
  const selectedClient = clients.find((client) => String(client._id) === clientId)
  const updateItem = (index, field, value) => setLineItems((items) => items.map((item, i) => i === index ? { ...item, [field]: value } : item))
  const selectCatalogService = (index, serviceId) => {
    const service = catalog.find((entry) => entry.id === serviceId)
    setLineItems((items) => items.map((item, i) => {
      if (i !== index) return item
      if (!service) return { ...item, serviceId: null, quoteServiceId: '', isCustom: true, unitPrice: '' }
      return {
        ...item,
        quoteServiceId: service.id,
        serviceId: invoiceCatalogServiceIds.has(service.id) ? service.id : null,
        categoryId: service.categoryId,
        isCustom: !invoiceCatalogServiceIds.has(service.id),
        description: service.name,
        unit: service.parsedPrice?.unit || 'forfait',
        unitPrice: service.parsedPrice ? String(service.parsedPrice.amount) : '',
      }
    }))
  }
  const selectCategory = (index, categoryId) => {
    setLineItems((items) => items.map((item, i) => i === index ? {
      ...item,
      categoryId,
      serviceId: null,
      quoteServiceId: '',
      isCustom: true,
      description: '',
      unit: 'forfait',
      unitPrice: '',
    } : item))
  }
  const selectFinish = (index, serviceId) => {
    if (serviceId === 'autre' || !serviceId) {
      setLineItems((items) => items.map((item, i) => i === index ? {
        ...item, serviceId: null, quoteServiceId: serviceId === 'autre' ? 'autre' : '', isCustom: true, description: '', unitPrice: '', unit: 'forfait',
      } : item))
      return
    }
    selectCatalogService(index, serviceId)
  }

  const handleCreateClient = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const response = await apiFetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newClient),
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de créer le client.')
      setClients((current) => [...current, result.client])
      setClientId(String(result.client._id))
      setShowNewClient(false)
      setNewClient({ firstName: '', lastName: '', phone: '', address: '' })
    } catch (createError) {
      setError(createError.message || 'Impossible de joindre le serveur.')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitLock.current) return
    submitLock.current = true
    setError('')
    setIsSaving(true)
    try {
      const response = await apiFetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey.current },
        body: JSON.stringify({ clientId, issueDate, dueDate: dueDate || null, lineItems, paymentNotes, requestId: requestId || null }),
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

  const field = 'mt-1 h-11 w-full rounded-lg border border-[var(--surface-border)] bg-white px-3 text-sm text-[var(--text)] focus:border-[var(--moss)] focus:outline-none focus:ring-2 focus:ring-[var(--moss)]/15'
  const label = 'block text-xs font-semibold uppercase tracking-wide text-[var(--muted-text)]'

  return (
    <div className="mx-auto max-w-5xl space-y-5 text-[var(--text)]">
      <Link to="/admin/invoices" aria-label="Retour" className="group inline-flex min-h-11 items-center gap-2.5 rounded-full border border-[#E1E6E8] bg-white py-1.5 pl-1.5 pr-5 text-sm font-semibold text-black shadow-sm transition-all duration-200 hover:-translate-x-0.5 hover:border-black/30 hover:bg-[#F7F8F8] hover:shadow-md active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"><span className="flex size-8 items-center justify-center rounded-full bg-black text-white transition-colors duration-200 group-hover:bg-[#202522]"><ArrowLeft size={16} strokeWidth={2.25} aria-hidden="true" /></span><span>Retour</span></Link>
      <header><h1 className="text-3xl font-bold tracking-tight">Nouvelle facture</h1><p className="mt-1 text-sm text-[var(--muted-text)]">Prévisualisez et vérifiez les montants avant l’enregistrement.</p></header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {isLoading ? <p role="status" className="rounded-xl bg-white p-8 text-sm">Chargement des informations…</p> : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {requestId && !request && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">Demande introuvable. La facture ne peut pas être enregistrée.</p>}
          {request && <section className="rounded-2xl border border-[var(--surface-border)] border-l-4 border-l-[var(--sand-gold)] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[var(--sand-gold)]">Demande liée · {new Date(request.createdAt).toLocaleDateString('fr-FR')}</p><h2 className="mt-1 text-lg font-bold">{request.propertyType || 'Projet'} — {request.wilaya || request.address || 'Adresse non renseignée'}</h2></div><span className="rounded-full bg-[#F3ECE5] px-3 py-1 text-xs font-semibold text-[#8C6B4F]">Préremplie depuis le devis</span></div>
            {request.projectDetails && <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--muted-text)]">{request.projectDetails}</p>}
          </section>}
          <section className="grid gap-5 rounded-2xl border border-[var(--surface-border)] bg-white p-5 shadow-sm sm:grid-cols-2">
            <div><label className={label}>Client<select required={!showNewClient} value={clientId} onChange={(e) => setClientId(e.target.value)} disabled={Boolean(requestId) || showNewClient} className={field}><option value="">Choisir un client…</option>{clients.map((client) => <option key={client._id} value={client._id}>{client.firstName} {client.lastName} — {client.phone}</option>)}</select></label>{!requestId && <button type="button" onClick={() => setShowNewClient((value) => !value)} className="mt-2 text-sm font-semibold text-[var(--moss)] hover:underline">{showNewClient ? 'Choisir un client existant' : '+ Créer un client'}</button>}</div>
            <div className="rounded-xl bg-[var(--bg)] p-4 text-sm"><p className="font-semibold">{selectedClient ? `${selectedClient.firstName} ${selectedClient.lastName}` : 'Aucun client sélectionné'}</p><p className="mt-1 text-[var(--muted-text)]">{selectedClient?.phone || '—'}</p><p className="mt-1 text-[var(--muted-text)]">{[selectedClient?.address, request?.wilaya].filter(Boolean).join(' · ') || 'Adresse non renseignée'}</p></div>
            {showNewClient && <fieldset className="space-y-3 rounded-xl border border-[var(--surface-border)] p-4 sm:col-span-2"><legend className="px-1 text-sm font-semibold">Nouveau client</legend><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Prénom<input required maxLength={120} autoComplete="given-name" value={newClient.firstName} onChange={(e) => setNewClient({ ...newClient, firstName: e.target.value })} className={field} /></label><label className={label}>Nom<input required maxLength={120} autoComplete="family-name" value={newClient.lastName} onChange={(e) => setNewClient({ ...newClient, lastName: e.target.value })} className={field} /></label><label className={label}>Téléphone<input required type="tel" maxLength={20} autoComplete="tel" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} className={field} /></label><label className={label}>Adresse (facultative)<input maxLength={500} autoComplete="street-address" value={newClient.address} onChange={(e) => setNewClient({ ...newClient, address: e.target.value })} className={field} /></label></div><button type="button" onClick={handleCreateClient} className="rounded-lg border border-[var(--moss)] px-4 py-2 text-sm font-semibold text-[var(--moss)]">Enregistrer le client</button></fieldset>}
            <label className={label}>Date d’émission<input required type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className={field} /></label>
            <label className={label}>Échéance (facultative)<input type="date" min={issueDate} value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={field} /></label>
          </section>
          <section className="space-y-4 rounded-2xl border border-[var(--surface-border)] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Prestations</h2><p className="text-sm text-[var(--muted-text)]">Choisissez une catégorie puis une finition. Le tarif catalogue reste modifiable.</p></div><button type="button" onClick={() => setLineItems((items) => [...items, { description: '', categoryId: '', quantity: '1', unit: 'forfait', unitPrice: '', discountPercentage: '0', isCustom: true }])} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--moss)] px-4 text-sm font-semibold text-white hover:opacity-90"><Plus size={16} /> + Ajouter une prestation</button></div>
            {lineItems.map((item, index) => <div key={index} className="grid gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--bg)] p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_.7fr_.8fr_.8fr_auto]">
              <label className={label}>Catégorie<select value={item.categoryId || ''} onChange={(e) => selectCategory(index, e.target.value)} className={field}><option value="">Choisir une catégorie…</option>{quoteServiceGroups.map((group) => <option key={group.label} value={group.label}>{group.label}</option>)}</select></label>
              <label className={label}>Finition ou prestation<select value={item.quoteServiceId || ''} onChange={(e) => selectFinish(index, e.target.value)} className={field}><option value="">Choisir une prestation…</option>{quoteServiceGroups.find((group) => group.label === item.categoryId)?.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></label>
              <label className={`${label} sm:col-span-2`}>{item.isCustom ? 'Nom de la prestation ou finition' : 'Description'}<input required maxLength={5000} placeholder={item.isCustom ? 'Saisissez le nom de la prestation…' : ''} value={item.description} onChange={(e) => updateItem(index, 'description', e.target.value)} className={field} /></label>
              <label className={label}>Quantité<input required type="number" min="0.01" max="100000" step="0.01" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', e.target.value)} className={field} /></label>
              <label className={label}>Unité<input maxLength={30} value={item.unit} onChange={(e) => updateItem(index, 'unit', e.target.value)} className={field} /></label>
              <label className={label}>Prix unitaire (DA)<input required type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(index, 'unitPrice', e.target.value)} className={field} /></label>
              <label className={label}>Remise %<input type="number" min="0" max="100" step="0.01" value={item.discountPercentage} onChange={(e) => updateItem(index, 'discountPercentage', e.target.value)} className={field} /></label>
              <div className="flex items-end justify-between gap-2 lg:flex-col lg:items-end"><p className="pb-2 text-sm font-bold">{money(totals.rows[index]?.lineTotal)}</p><button type="button" disabled={lineItems.length === 1} onClick={() => setLineItems((items) => items.filter((_, i) => i !== index))} aria-label={`Supprimer la ligne ${index + 1}`} className="grid h-10 w-10 place-items-center rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-40"><Trash2 size={17} /></button></div>
            </div>)}
          </section>
          <section className="grid gap-5 rounded-2xl border border-[var(--surface-border)] bg-white p-5 shadow-sm sm:grid-cols-[1fr_1fr]">
            <label className={label}>Conditions et notes<textarea rows={3} maxLength={2000} value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--surface-border)] p-3 text-sm" /></label>
            <div className="rounded-xl bg-[#17212D] p-4 text-sm text-white sm:col-span-2"><div className="ml-auto max-w-xs space-y-2"><p className="flex justify-between text-[#E4BD78]"><span>Remises</span><span>− {money(totals.discountTotal)}</span></p><p className="flex justify-between border-t border-white/20 pt-2 text-lg font-bold"><span>Total</span><span>{money(totals.total)}</span></p></div></div>
          </section>
          <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={() => setShowPreview(true)} disabled={!clientId || showNewClient || (requestId && !request) || lineItems.some((item) => !item.description || item.unitPrice === '')} className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-white px-5 text-sm font-semibold hover:bg-[var(--bg)] disabled:opacity-50"><Eye size={17} /> Prévisualiser</button><button type="submit" disabled={isSaving || !clientId || showNewClient || (requestId && !request)} className="h-12 rounded-xl bg-[var(--moss)] px-6 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">{isSaving ? 'Enregistrement…' : 'Enregistrer la facture'}</button></div>
        </form>
      )}
      {showPreview && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowPreview(false) }}><section role="dialog" aria-modal="true" aria-labelledby="invoice-preview-title" className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-[var(--sand-gold)]">Aperçu · non enregistré</p><h2 id="invoice-preview-title" className="mt-1 text-2xl font-bold">Facture — aperçu</h2><p className="text-sm text-[var(--muted-text)]">Aucun numéro n’est réservé avant l’enregistrement.</p></div><button type="button" aria-label="Fermer l’aperçu" onClick={() => setShowPreview(false)} className="rounded-lg p-2 hover:bg-gray-100"><X size={20} /></button></div><div className="my-6 grid gap-3 border-y py-4 text-sm sm:grid-cols-2"><p><strong>Client :</strong> {selectedClient?.firstName} {selectedClient?.lastName}</p><p><strong>Téléphone :</strong> {selectedClient?.phone}</p><p><strong>Émission :</strong> {new Date(`${issueDate}T00:00:00`).toLocaleDateString('fr-FR')}</p><p><strong>Échéance :</strong> {dueDate ? new Date(`${dueDate}T00:00:00`).toLocaleDateString('fr-FR') : '—'}</p>{request && <p className="sm:col-span-2"><strong>Demande :</strong> {request.propertyType} · {request.address} {request.wilaya}</p>}</div><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Prestation</th><th>Qté</th><th>Prix</th><th>Remise</th><th className="text-right">Total</th></tr></thead><tbody>{lineItems.map((item, index) => <tr key={index} className="border-b"><td className="py-3">{item.description} <span className="text-gray-500">({item.unit})</span></td><td>{item.quantity}</td><td>{money(item.unitPrice)}</td><td>{money(totals.rows[index]?.discountAmount)}</td><td className="text-right font-semibold">{money(totals.rows[index]?.lineTotal)}</td></tr>)}</tbody></table></div><div className="ml-auto mt-5 max-w-xs space-y-2 text-sm"><p className="flex justify-between"><span>Remise</span><span>− {money(totals.discountTotal)}</span></p><p className="flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>{money(totals.total)}</span></p></div>{paymentNotes && <p className="mt-5 whitespace-pre-wrap border-t pt-4 text-sm"><strong>Notes :</strong> {paymentNotes}</p>}<div className="mt-6 flex justify-end"><button type="button" onClick={() => setShowPreview(false)} className="h-11 rounded-lg bg-[var(--moss)] px-5 font-semibold text-white">Retour au formulaire</button></div></section></div>}
    </div>
  )
}

export default InvoiceCreate
