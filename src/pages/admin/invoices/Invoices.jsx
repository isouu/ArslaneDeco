import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Phone,
  Plus,
  Search,
  SearchX,
  Trash2,
} from 'lucide-react'
import { apiFetch, clearAuthToken } from '@/lib/api'
import downloadInvoicePdf from './PdfFacture'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
  Bouton d'action : orange #F77F00
*/

const formatAmount = (amount) =>
  `${Number(amount || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DA`

const formatDate = (date) => new Date(date).toLocaleDateString('fr-FR')

const getClient = (invoice) => invoice.clientSnapshot || invoice.client || {}
const getClientName = (client) => `${client.firstName || ''} ${client.lastName || ''}`.trim()
const getClientKey = (invoice) => {
  const clientId = invoice.client?._id || invoice.client?.id
  if (clientId) return String(clientId)
  const client = getClient(invoice)
  return `${getClientName(client).toLocaleLowerCase('fr')}|${String(client.phone || '')}`
}
const normalizeSearch = (value) => String(value || '').trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const getDescription = (invoice) =>
  (invoice.lineItems?.length
    ? invoice.lineItems.map((item) => item.description)
    : [invoice.description]
  ).filter(Boolean).join(' · ')

const getInvoiceDate = (invoice) => new Date(invoice.createdAt || 0)

const FILTERS = [
  { value: 'all', label: 'Tous', active: 'bg-[#001B48] text-white border-[#001B48]' },
  { value: 'paid', label: 'Acquittées', active: 'bg-emerald-50 text-emerald-700 border-emerald-300' },
  { value: 'unpaid', label: 'À régler', active: 'bg-amber-50 text-amber-700 border-amber-300' },
]

const label = 'text-[10px] font-semibold uppercase tracking-wider text-[#018ABE]'
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#018ABE]'

const InvoiceSkeleton = () => (
  <li className="animate-pulse overflow-hidden rounded-2xl border border-[#97CADB]/60 bg-white shadow-md" aria-hidden="true">
    <div className="space-y-4 p-5">
      <div className="flex justify-between gap-3">
        <div className="space-y-2">
          <div className="h-2.5 w-14 rounded bg-[#D6E8EE]" />
          <div className="h-5 w-28 rounded bg-[#97CADB]/50" />
        </div>
        <div className="h-6 w-20 rounded-full bg-[#D6E8EE]" />
      </div>
      <div className="space-y-2">
        <div className="h-2.5 w-16 rounded bg-[#D6E8EE]" />
        <div className="h-4 w-40 rounded bg-[#97CADB]/50" />
      </div>
      <div className="h-20 rounded-xl bg-[#D6E8EE]" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-8 rounded bg-[#D6E8EE]" />
        <div className="h-8 rounded bg-[#D6E8EE]" />
      </div>
    </div>
    <div className="flex items-center justify-between border-t border-[#D6E8EE] px-5 py-4">
      <div className="h-7 w-28 rounded bg-[#97CADB]/50" />
      <div className="h-11 w-24 rounded-xl bg-[#97CADB]/50" />
    </div>
  </li>
)

const StatusBadge = ({ paid }) =>
  paid ? (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-200">
      <CheckCircle2 size={13} aria-hidden="true" />
      Acquittée
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-inset ring-amber-200">
      <Clock size={13} aria-hidden="true" />
      À régler
    </span>
  )

const Invoices = () => {
  const [invoices, setInvoices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedClientKey, setSelectedClientKey] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [updatingPaymentId, setUpdatingPaymentId] = useState('')
  const [deletingInvoiceId, setDeletingInvoiceId] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [invoiceToDelete, setInvoiceToDelete] = useState(null)
  const navigate = useNavigate()

  const loadInvoices = useCallback(async () => {
    try {
      const response = await apiFetch('/api/invoices', {}, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de charger les factures.')
      setInvoices(result.invoices)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de joindre le serveur.')
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    let isActive = true
    queueMicrotask(() => {
      if (isActive) loadInvoices()
    })
    return () => {
      isActive = false
    }
  }, [loadInvoices])

  useEffect(() => {
    if (!invoiceToDelete) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setInvoiceToDelete(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [invoiceToDelete])

  const retry = () => {
    setError('')
    setIsLoading(true)
    loadInvoices()
  }

  const handleDownloadPdf = async (invoice) => {
    try {
      await downloadInvoicePdf(invoice)
    } catch (downloadError) {
      window.alert(downloadError.message || 'Impossible de générer le PDF.')
    }
  }

  const updatePaymentStatus = async (invoiceId, paymentStatus) => {
    setUpdatingPaymentId(invoiceId)
    setError('')
    try {
      const response = await apiFetch(`/api/invoices/${invoiceId}/payment-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus }),
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de modifier le statut du paiement.')
      setInvoices((current) => current.map((invoice) => invoice._id === invoiceId ? result.invoice : invoice))
      window.dispatchEvent(new Event('admin:invoice-payment-updated'))
    } catch (requestError) {
      setError(requestError.message || 'Impossible de modifier le statut du paiement.')
    } finally {
      setUpdatingPaymentId('')
    }
  }

  const deleteInvoice = async (invoice) => {
    setDeletingInvoiceId(invoice._id)
    setDeleteError('')
    try {
      const response = await apiFetch(`/api/invoices/${invoice._id}`, {
        method: 'DELETE',
      }, { authenticated: true })
      if (response.status === 401) {
        clearAuthToken()
        navigate('/login', { replace: true })
        return
      }
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Impossible de supprimer la facture.')
      setInvoices((current) => current.filter((item) => item._id !== invoice._id))
      window.dispatchEvent(new Event('admin:invoice-deleted'))
    } catch (requestError) {
      setDeleteError(requestError.message || 'Impossible de supprimer la facture.')
    } finally {
      setDeletingInvoiceId('')
      setInvoiceToDelete(null)
    }
  }

  const resetFilters = () => {
    setSearch('')
    setSelectedClientKey('')
    setPaymentFilter('all')
  }

  const clientSuggestions = useMemo(() => {
    const query = normalizeSearch(search)
    if (!query || selectedClientKey) return []
    const uniqueClients = new Map()
    for (const invoice of invoices) {
      const client = getClient(invoice)
      const name = getClientName(client)
      const key = getClientKey(invoice)
      if (!name || uniqueClients.has(key)) continue
      uniqueClients.set(key, { key, name })
    }
    return [...uniqueClients.values()]
      .filter((client) => normalizeSearch(client.name).includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      .slice(0, 3)
  }, [invoices, search, selectedClientKey])

  const visibleInvoices = useMemo(() => {
    const query = normalizeSearch(search)
    const filtered = invoices.filter((invoice) => {
      const client = getClient(invoice)
      const clientName = getClientName(client)
      const matchesSearch = selectedClientKey
        ? getClientKey(invoice) === selectedClientKey
        : !query || [
          invoice.invoiceNumber,
          clientName,
          client.phone,
          getDescription(invoice),
        ].some((value) => normalizeSearch(value).includes(query))
      const matchesStatus = paymentFilter === 'all' || (invoice.paymentStatus || 'unpaid') === paymentFilter
      return matchesSearch && matchesStatus
    })

    return [...filtered].sort((a, b) => getInvoiceDate(b) - getInvoiceDate(a))
  }, [invoices, paymentFilter, search, selectedClientKey])

  const unpaidTotal = invoices
    .filter((invoice) => invoice.paymentStatus !== 'paid')
    .reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0)

  const hasFilters = search.trim() !== '' || paymentFilter !== 'all'

  return (
    <div className="mx-auto max-w-6xl text-[#001B48]">
      {/* En-tête */}
      <header className="mb-6 flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-[#001B48] via-[#02457A] to-[#018ABE] p-6 text-white shadow-lg shadow-[#001B48]/20 sm:p-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold uppercase tracking-tight text-white">Factures</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 font-medium text-[#D6E8EE] backdrop-blur-sm">
              {invoices.length} facture{invoices.length > 1 ? 's' : ''}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#97CADB] px-3 py-1.5 font-bold text-[#001B48]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#02457A]">Reste à recouvrer</span>
              {formatAmount(unpaidTotal)}
            </span>
          </div>
        </div>

        <Link
          to="/admin/invoices/new"
          className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F77F00] px-5 text-sm font-bold text-white shadow-md shadow-[#F77F00]/30 transition-all hover:bg-[#E06F00] hover:shadow-lg active:scale-[0.98] md:w-auto ${focusRing}`}
        >
          <Plus size={18} aria-hidden="true" />
          Nouvelle facture
        </Link>
      </header>

      {/* Recherche et filtres */}
      <div className="mb-6 space-y-3">
        <div className="relative">
          <label className="relative block">
            <span className="sr-only">Rechercher une facture</span>
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#018ABE]" aria-hidden="true" />
            <input
              type="search"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={Boolean(search.trim() && !selectedClientKey)}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setSelectedClientKey('')
              }}
              placeholder="Rechercher par N° facture, client, prestation..."
              className="h-12 w-full rounded-full border border-[#97CADB] bg-white pl-11 pr-4 text-sm text-[#001B48] shadow-sm transition-colors placeholder:text-[#02457A]/60 hover:border-[#018ABE] focus:border-[#018ABE] focus:outline-none focus:ring-4 focus:ring-[#018ABE]/15"
            />
          </label>
          {search.trim() && !selectedClientKey && (
            <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-[#97CADB] bg-white shadow-xl shadow-[#001B48]/10">
              {clientSuggestions.length ? (
                <ul role="listbox" aria-label="Suggestions de clients" className="p-1.5">
                  {clientSuggestions.map((client) => (
                    <li key={client.key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected="false"
                        onClick={() => {
                          setSearch(client.name)
                          setSelectedClientKey(client.key)
                        }}
                        className="w-full rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-[#001B48] transition-colors hover:bg-[#D6E8EE] focus-visible:bg-[#D6E8EE] focus-visible:outline-none"
                      >
                        {client.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-sm text-[#02457A]">Aucun client trouvé</p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filtrer par paiement" className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            {FILTERS.map((filter) => {
              const isActive = paymentFilter === filter.value
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setPaymentFilter(filter.value)}
                  className={`h-10 shrink-0 rounded-full border px-4 text-[11px] font-bold uppercase tracking-wider transition-colors ${focusRing} ${
                    isActive
                      ? filter.active
                      : 'border-[#97CADB] bg-white text-[#02457A] hover:border-[#018ABE] hover:bg-[#D6E8EE]'
                  }`}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Chargement */}
      {isLoading && (
        <ul role="status" aria-label="Chargement des factures" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <InvoiceSkeleton />
          <InvoiceSkeleton />
          <InvoiceSkeleton />
        </ul>
      )}

      {/* Erreur réseau */}
      {!isLoading && error && (
        <div role="alert" className="flex flex-col items-center rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle size={22} aria-hidden="true" />
          </span>
          <p className="mt-4 font-semibold text-[#001B48]">Impossible de charger les factures</p>
          <p className="mt-1 max-w-sm text-sm text-[#02457A]">{error}</p>
          <button type="button" onClick={retry} className={`mt-5 h-11 rounded-xl bg-[#001B48] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#02457A] ${focusRing}`}>
            Réessayer
          </button>
        </div>
      )}

      {/* Liste vide */}
      {!isLoading && !error && invoices.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#97CADB] bg-white px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D6E8EE] text-[#02457A]">
            <FileText size={22} aria-hidden="true" />
          </span>
          <p className="mt-4 font-semibold text-[#001B48]">Aucune facture pour le moment</p>
          <p className="mt-1 text-sm text-[#02457A]">Créez votre première facture pour la retrouver ici.</p>
          <Link to="/admin/invoices/new" className={`mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F77F00] px-5 text-sm font-bold text-white shadow-md shadow-[#F77F00]/30 transition-colors hover:bg-[#E06F00] ${focusRing}`}>
            <Plus size={16} aria-hidden="true" />
            Nouvelle facture
          </Link>
        </div>
      )}

      {/* Aucun résultat */}
      {!isLoading && !error && invoices.length > 0 && visibleInvoices.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border border-[#97CADB]/60 bg-white px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D6E8EE] text-[#02457A]">
            <SearchX size={22} aria-hidden="true" />
          </span>
          <p className="mt-4 font-semibold text-[#001B48]">Aucun résultat</p>
          <p className="mt-1 text-sm text-[#02457A]">Aucune facture ne correspond à votre recherche.</p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className={`mt-5 h-11 rounded-xl border border-[#97CADB] px-5 text-sm font-semibold text-[#001B48] transition-colors hover:bg-[#D6E8EE] ${focusRing}`}>
              Effacer la recherche
            </button>
          )}
        </div>
      )}

      {/* Cartes factures */}
      {!isLoading && !error && deleteError && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {deleteError}
        </div>
      )}
      {!isLoading && !error && visibleInvoices.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleInvoices.map((invoice) => {
            const client = getClient(invoice)
            const isPaid = invoice.paymentStatus === 'paid'
            return (
              <li
                key={invoice._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#97CADB]/60 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#018ABE] hover:shadow-lg hover:shadow-[#001B48]/10"
              >
                {/* Bandeau de statut */}
                <div className={`h-1.5 ${isPaid ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#02457A] to-[#018ABE]'}`} aria-hidden="true" />

                <div className="flex-1 space-y-4 p-4 sm:p-5">
                  {/* Numéro + statut */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={label}>Facture</p>
                      <h2 className="mt-0.5 break-words text-lg font-bold tracking-tight text-[#001B48]">
                        <Link to={`/admin/invoices/${invoice._id}`} className="hover:text-[#018ABE] hover:underline">
                          {invoice.invoiceNumber || 'Sans numéro'}
                        </Link>
                      </h2>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge paid={isPaid} />
                      <label className="sr-only" htmlFor={`payment-status-${invoice._id}`}>Statut du paiement</label>
                      <select
                        id={`payment-status-${invoice._id}`}
                        value={invoice.paymentStatus || 'unpaid'}
                        disabled={updatingPaymentId === invoice._id}
                        onChange={(event) => updatePaymentStatus(invoice._id, event.target.value)}
                        className="rounded-lg border border-[#97CADB] bg-white px-2 py-1 text-[11px] font-semibold text-[#02457A] focus:border-[#018ABE] focus:outline-none disabled:cursor-wait disabled:opacity-60"
                      >
                        <option value="unpaid">Non payée</option>
                        <option value="paid">Payée</option>
                      </select>
                    </div>
                  </div>

                  {/* Client */}
                  <div className="min-w-0">
                    <p className={label}>Facturé à</p>
                    <p className="mt-0.5 break-words text-sm font-semibold text-[#001B48]">
                      {client.firstName} {client.lastName}
                    </p>
                    {client.phone && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#02457A]">
                        <Phone size={12} aria-hidden="true" />
                        {client.phone}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="rounded-xl bg-[#D6E8EE]/50 px-3.5 py-3 ring-1 ring-inset ring-[#97CADB]/50">
                    <p className={label}>Description des travaux</p>
                    <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap break-words text-sm text-[#02457A]">
                      {getDescription(invoice) || '—'}
                    </p>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-start gap-2">
                      <CalendarDays size={16} className="mt-0.5 shrink-0 text-[#018ABE]" aria-hidden="true" />
                      <div>
                        <p className={label}>Émission</p>
                        <p className="mt-0.5 text-sm font-medium text-[#001B48]">{formatDate(invoice.issueDate || invoice.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <CalendarDays size={16} className="mt-0.5 shrink-0 text-[#018ABE]" aria-hidden="true" />
                      <div>
                        <p className={label}>Échéance</p>
                        <p className="mt-0.5 text-sm font-medium text-[#001B48]">{invoice.dueDate ? formatDate(invoice.dueDate) : '—'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pied de carte */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6E8EE] bg-[#D6E8EE]/30 px-4 py-4 sm:px-5">
                  <div className="min-w-0">
                    <p className={label}>Total net TTC</p>
                    <p className="truncate text-2xl font-extrabold tabular-nums tracking-tight text-[#001B48]">
                      {formatAmount(invoice.amount)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(invoice)}
                      className={`inline-flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-[#02457A] px-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#001B48] active:scale-[0.98] ${focusRing}`}
                    >
                      <Download size={16} aria-hidden="true" />
                      Télécharger
                    </button>
                    <button
                      type="button"
                      onClick={() => setInvoiceToDelete(invoice)}
                      disabled={deletingInvoiceId === invoice._id}
                      aria-label={`Supprimer la facture ${invoice.invoiceNumber || 'sans numéro'}`}
                      title="Supprimer la facture"
                      className="inline-flex size-11 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {/* Fenêtre de confirmation de suppression */}
      {invoiceToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001B48]/60 p-4 backdrop-blur-sm"
          onClick={() => deletingInvoiceId !== invoiceToDelete._id && setInvoiceToDelete(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-text"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#97CADB] bg-white p-6 shadow-2xl"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={22} aria-hidden="true" />
            </span>
            <h2 id="delete-title" className="mt-4 text-lg font-bold text-[#001B48]">
              Voulez-vous supprimer cette facture ?
            </h2>
            <p id="delete-text" className="mt-2 text-sm leading-6 text-[#02457A]">
              La facture <span className="font-bold text-[#001B48]">{invoiceToDelete.invoiceNumber || 'sans numéro'}</span> sera
              supprimée définitivement. Cette action est irréversible.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                autoFocus
                onClick={() => setInvoiceToDelete(null)}
                disabled={deletingInvoiceId === invoiceToDelete._id}
                className={`h-11 rounded-xl border border-[#97CADB] px-5 text-sm font-semibold text-[#001B48] transition-colors hover:bg-[#D6E8EE] disabled:opacity-60 ${focusRing}`}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => deleteInvoice(invoiceToDelete)}
                disabled={deletingInvoiceId === invoiceToDelete._id}
                className={`h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-wait disabled:opacity-60 ${focusRing}`}
              >
                {deletingInvoiceId === invoiceToDelete._id ? 'Suppression…' : 'Oui, supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Invoices