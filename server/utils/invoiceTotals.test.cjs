const test = require('node:test')
const assert = require('node:assert/strict')
const { calculateInvoiceTotals } = require('./invoiceTotals.cjs')

test('recalcule le sous-total à partir des prix unitaires et des quantités', () => {
  const totals = calculateInvoiceTotals([
    { quantity: 2, unitPrice: 2000 },
    { quantity: 1, unitPrice: 2300 },
  ])

  assert.equal(totals.subtotal, 6300)
  assert.equal(totals.amount, 6300)
  assert.equal('taxAmount' in totals, false)
  assert.equal('discountTotal' in totals, false)
})

test('calcule les trois modes détaillés de fourniture et pose', () => {
  const materials = [
    { name: 'Peinture', quantity: 2, unitPrice: 100 },
    { name: 'Rouleau', quantity: 1, unitPrice: 50 },
  ]
  const baseItem = { pricingMode: 'supply-installation', pricingMethod: 'detailed', quantity: 1, materials, labourCost: 300 }

  assert.equal(calculateInvoiceTotals([{ ...baseItem, supplyMode: 'supply-and-installation' }]).amount, 550)
  assert.equal(calculateInvoiceTotals([{ ...baseItem, supplyMode: 'installation-only' }]).amount, 300)
  assert.equal(calculateInvoiceTotals([{ ...baseItem, supplyMode: 'supply-only' }]).amount, 250)
})

test('calcule les prix simples, fixes et la préparation des murs au m²', () => {
  const totals = calculateInvoiceTotals([
    { pricingMode: 'supply-installation', pricingMethod: 'simple', pricingType: 'unit', quantity: 3, unitPrice: 120 },
    { pricingMode: 'supply-installation', pricingMethod: 'simple', pricingType: 'fixed', quantity: 1, fixedTotal: 400 },
    { pricingMode: 'wall-preparation', pricingMethod: 'per-sqm', quantity: 12, unitPrice: 35 },
    { pricingMode: 'wall-preparation', pricingMethod: 'fixed', quantity: 1, fixedTotal: 200 },
  ])

  assert.equal(totals.amount, 1380)
})
