const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100

const calculateInvoiceLine = ({ quantity, unitPrice, discountPercentage = 0 }) => {
  const lineSubtotal = roundCurrency(quantity * unitPrice)
  const discountAmount = Math.min(
    lineSubtotal,
    roundCurrency(lineSubtotal * discountPercentage / 100),
  )
  return {
    lineSubtotal,
    discountAmount,
    lineTotal: roundCurrency(lineSubtotal - discountAmount),
  }
}

const calculateInvoiceTotals = (lineItems) => {
  const calculatedLines = lineItems.map((item) => calculateInvoiceLine(item))
  const subtotal = roundCurrency(calculatedLines.reduce((sum, line) => sum + line.lineSubtotal, 0))
  const discountTotal = roundCurrency(calculatedLines.reduce((sum, line) => sum + line.discountAmount, 0))
  const amount = Math.max(0, roundCurrency(subtotal - discountTotal))

  return {
    lines: calculatedLines,
    subtotal,
    discountTotal,
    amount,
  }
}

module.exports = { calculateInvoiceLine, calculateInvoiceTotals }
