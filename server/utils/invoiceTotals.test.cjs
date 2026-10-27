const test = require('node:test')
const assert = require('node:assert/strict')
const { calculateInvoiceTotals } = require('./invoiceTotals.cjs')

test('recalcule le sous-total et le total hors taxes à partir des lignes', () => {
  const totals = calculateInvoiceTotals([
    { quantity: 1, unitPrice: 2000 },
    { quantity: 1, unitPrice: 2300 },
  ])

  assert.equal(totals.subtotal, 4300)
  assert.equal(totals.amount, 4300)
  assert.equal('taxAmount' in totals, false)
})
