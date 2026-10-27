import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, clearAuthToken } from '@/lib/api'

/**
 * LOGIC — everything that is not looking or layout.
 * Part 1: pure helpers (formatting, buildSummary). Part 2: the useDashboardData hook.
 */

/* ====================== 1. Pure helpers ====================== */

/* ---------- Formatting ---------- */

export const formatDA = (value) => `${Math.round(value).toLocaleString('fr-FR')} DA`
export const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })

export const toDate = (value) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export const formatDay = (date) =>
  date ? date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''

export const plural = (count, one, many) => `${count} ${count > 1 ? many : one}`

// Round an axis maximum up to 1 / 2 / 5 × 10ⁿ so gridlines land on clean numbers.
export const niceMax = (value) => {
  const power = 10 ** Math.floor(Math.log10(value))
  const n = value / power
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * power
}

/* ---------- Data shaping ---------- */

const amountOf = (invoice) => Number(invoice.amount) || 0
const isPaid = (invoice) => invoice.paymentStatus === 'paid'

export const MONTHS_SHOWN = 6

export function buildSummary({ requests, invoices }) {
  const now = new Date()
  const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`
  const thisMonth = monthKey(now)
  const inThisMonth = (item) => {
    const date = toDate(item.createdAt)
    return date ? monthKey(date) === thisMonth : false
  }

  const invoicedTotal = invoices.reduce((sum, invoice) => sum + amountOf(invoice), 0)
  const unpaidInvoices = invoices.filter((invoice) => !isPaid(invoice))
  const unpaidTotal = unpaidInvoices.reduce((sum, invoice) => sum + amountOf(invoice), 0)
  const collectionRate = invoicedTotal > 0 ? Math.round(((invoicedTotal - unpaidTotal) / invoicedTotal) * 100) : 0

  // Last 6 months, oldest → newest
  const months = Array.from({ length: MONTHS_SHOWN }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS_SHOWN - 1 - index), 1)
    return {
      key: monthKey(date),
      label: date.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''),
      long: date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      paid: 0,
      unpaid: 0,
    }
  })
  invoices.forEach((invoice) => {
    const date = toDate(invoice.createdAt)
    const month = date && months.find((item) => item.key === monthKey(date))
    if (!month) return
    if (isPaid(invoice)) month.paid += amountOf(invoice)
    else month.unpaid += amountOf(invoice)
  })

  // Recent activity: newest 6 across invoices + quote requests
  const activity = [
    ...invoices.map((invoice) => ({
      key: `invoice-${invoice.id ?? invoice._id ?? invoice.number}`,
      title: invoice.number ? `Facture ${invoice.number}` : 'Facture',
      who: invoice.clientName ?? invoice.client?.name ?? '',
      amount: amountOf(invoice),
      paid: isPaid(invoice),
      date: toDate(invoice.createdAt),
      to: '/admin/invoices',
      kind: 'invoice',
    })),
    ...requests.map((request) => ({
      key: `request-${request.id ?? request._id}`,
      title: 'Demande de devis',
      who: request.clientName ?? request.fullName ?? request.name ?? '',
      date: toDate(request.createdAt),
      to: '/admin/requests',
      kind: 'request',
    })),
  ]
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
    .slice(0, 6)

  return {
    requestCount: requests.length,
    requestsThisMonth: requests.filter(inThisMonth).length,
    invoiceCount: invoices.length,
    invoicesThisMonth: invoices.filter(inThisMonth).length,
    invoicedTotal,
    unpaidTotal,
    unpaidCount: unpaidInvoices.length,
    collectionRate,
    months,
    periodTotal: months.reduce((sum, month) => sum + month.paid + month.unpaid, 0),
    chartHasData: months.some((month) => month.paid + month.unpaid > 0),
    activity,
  }
}

/* ====================== 2. Data hook ====================== */

/**
 * All data logic for the dashboard.
 * Returns: { summary, isLoading, showSkeleton, error, retry }
 */
export function useDashboardData() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [showSkeleton, setShowSkeleton] = useState(false)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      try {
        const [requestsResponse, invoicesResponse] = await Promise.all([
          apiFetch('/api/requests', {}, { authenticated: true }),
          apiFetch('/api/invoices', {}, { authenticated: true }),
        ])
        if (requestsResponse.status === 401 || invoicesResponse.status === 401) {
          clearAuthToken()
          navigate('/login', { replace: true })
          return
        }
        const [requestsResult, invoicesResult] = await Promise.all([
          requestsResponse.json(),
          invoicesResponse.json(),
        ])
        if (!requestsResponse.ok) throw new Error(requestsResult.message || 'Requests request failed')
        if (!invoicesResponse.ok) throw new Error(invoicesResult.message || 'Invoices request failed')
        if (isActive) {
          setData({
            requests: requestsResult.requests ?? [],
            invoices: invoicesResult.invoices ?? [],
          })
          setError(null)
        }
      } catch (requestError) {
        if (isActive) {
          setError({ message: requestError?.message || 'Unknown error', at: new Date().toISOString() })
        }
      }
    }

    load()
    window.addEventListener('admin:request-created', load)
    window.addEventListener('admin:request-updated', load)
    return () => {
      isActive = false
      window.removeEventListener('admin:request-created', load)
      window.removeEventListener('admin:request-updated', load)
    }
  }, [navigate, reloadKey])

  const summary = useMemo(() => (data ? buildSummary(data) : null), [data])
  const isLoading = !data && !error

  // Loader rule: nothing under 100ms, then a layout-matched skeleton.
  useEffect(() => {
    if (!isLoading) {
      setShowSkeleton(false)
      return undefined
    }
    const timer = setTimeout(() => setShowSkeleton(true), 100)
    return () => clearTimeout(timer)
  }, [isLoading])

  const retry = () => {
    setError(null)
    setReloadKey((key) => key + 1)
  }

  return { summary, isLoading, showSkeleton, error, retry }
}