const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100

const calculateInvoiceLine = (item) => {
  let lineSubtotal = 0
  let materialsTotal = 0
  const materials = (Array.isArray(item.materials) ? item.materials : [])
    .filter((material) => material && String(material.name || '').trim())
    .map((material) => {
      const subtotal = roundCurrency(Number(material.quantity) * Number(material.unitPrice))
      materialsTotal = roundCurrency(materialsTotal + subtotal)
      return { ...material, name: String(material.name).trim(), subtotal }
    })

  if (item.pricingMode === 'supply-installation') {
    if (item.pricingMethod === 'detailed') {
      const labourCost = roundCurrency(Number(item.labourCost) || 0)
      lineSubtotal = item.supplyMode === 'installation-only'
        ? labourCost
        : item.supplyMode === 'supply-only'
          ? materialsTotal
          : roundCurrency(materialsTotal + labourCost)
    } else {
      lineSubtotal = item.pricingType === 'fixed'
        ? roundCurrency(Number(item.fixedTotal))
        : roundCurrency(Number(item.quantity) * Number(item.unitPrice))
    }
  } else if (item.pricingMode === 'wall-preparation' && item.pricingMethod === 'fixed') {
    lineSubtotal = roundCurrency(Number(item.fixedTotal))
  } else {
    lineSubtotal = roundCurrency(Number(item.quantity) * Number(item.unitPrice))
  }

  return {
    lineSubtotal,
    lineTotal: lineSubtotal,
    materials,
    materialsTotal,
  }
}

const calculateInvoiceTotals = (lineItems) => {
  const calculatedLines = lineItems.map((item) => calculateInvoiceLine(item))
  const subtotal = roundCurrency(calculatedLines.reduce((sum, line) => sum + line.lineSubtotal, 0))

  return {
    lines: calculatedLines,
    subtotal,
    amount: subtotal,
  }
}

module.exports = { calculateInvoiceLine, calculateInvoiceTotals }
