const toNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const getRecentMonthSeries = (rows, now = new Date()) => {
  const amountsByMonth = new Map(rows.map((row) => [
    `${row._id.year}-${row._id.month}`,
    { amount: toNumber(row.amount), count: toNumber(row.count), paidAmount: toNumber(row.paidAmount) },
  ]))
  const monthLabels = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' })
  const months = []

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1))
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`
    const values = amountsByMonth.get(key) || { amount: 0, count: 0, paidAmount: 0 }
    months.push({
      key,
      label: monthLabels.format(date).replace('.', ''),
      amount: values.amount,
      count: values.count,
      paidAmount: values.paidAmount,
    })
  }
  return months
}

const calculateDashboardStats = ({
  invoiceSummary,
  requestSummary,
  invoiceStatusRows,
  invoiceMonthlyRows,
  requestMonthlyRows,
  overdueCount,
  recentInvoices,
  recentRequests,
  now = new Date(),
}) => {
  const invoiceTotals = invoiceSummary || {}
  const requestTotals = requestSummary || {}
  const invoiceMonths = getRecentMonthSeries(invoiceMonthlyRows || [], now)
  const requestMonths = getRecentMonthSeries(requestMonthlyRows || [], now)

  return {
    invoices: {
      total: toNumber(invoiceTotals.totalInvoiced),
      collected: toNumber(invoiceTotals.collected),
      outstanding: toNumber(invoiceTotals.outstanding),
      count: toNumber(invoiceTotals.count),
      unpaidCount: toNumber(invoiceTotals.unpaidCount),
      overdueCount: toNumber(overdueCount),
      statuses: (invoiceStatusRows || []).map((row) => ({
        status: row._id || 'unpaid',
        count: toNumber(row.count),
        amount: toNumber(row.amount),
      })),
      monthly: invoiceMonths,
      monthComparison: {
        currentAmount: invoiceMonths.at(-1)?.amount || 0,
        previousAmount: invoiceMonths.at(-2)?.amount || 0,
        currentCount: invoiceMonths.at(-1)?.count || 0,
        previousCount: invoiceMonths.at(-2)?.count || 0,
      },
      recent: recentInvoices || [],
    },
    requests: {
      count: toNumber(requestTotals.count),
      newCount: toNumber(requestTotals.newCount),
      pendingCount: toNumber(requestTotals.pendingCount),
      monthly: requestMonths,
      monthComparison: {
        currentCount: requestMonths.at(-1)?.count || 0,
        previousCount: requestMonths.at(-2)?.count || 0,
      },
      recent: recentRequests || [],
    },
  }
}

module.exports = { calculateDashboardStats, getRecentMonthSeries }
