import test from 'node:test'
import assert from 'node:assert/strict'
import { createQuoteRequestPayload } from './quoteRequestPayload.js'

const values = {
  firstName: '  Lina ', lastName: 'Benali ', phone: '0550 123456', wilaya: 'Oran',
  address: 'Centre', propertyType: 'appartement', projectDetails: '  Rénovation  ',
}

test('known room surfaces are sent separately without dimensions or recalculation', () => {
  const rooms = [
    { type: 'chambre', name: 'Chambre 1', surfaceSqm: '15', services: ['murs'] },
    { type: 'chambre', name: 'Chambre 2', surfaceSqm: '12', services: ['murs', 'plafond'] },
    { type: 'salon', name: 'Salon', surfaceSqm: '', services: ['sol'] },
  ]
  const payload = createQuoteRequestPayload({
    values, measurementMode: 'known', rooms, roomCounts: {}, requestedServices: [],
    preferredAvailability: '', photos: [], estimateLines: [{ serviceName: 'Peinture', surfaceSqm: 27 }],
    estimatedTotalDA: 5000, estimateNeedsQuote: false,
  })
  assert.deepEqual(payload.rooms.map(({ name, surfaceSqm }) => ({ name, surfaceSqm })), [
    { name: 'Chambre 1', surfaceSqm: 15 },
    { name: 'Chambre 2', surfaceSqm: 12 },
    { name: 'Salon', surfaceSqm: null },
  ])
  assert.ok(payload.rooms.every((room) => !('length' in room) && !('width' in room) && !('height' in room)))
  assert.equal(payload.estimatedTotalDA, 5000)
  assert.deepEqual(payload.requestedServices, ['murs', 'plafond', 'sol'])
})

test('unknown dimensions never send dimensions or estimated amounts', () => {
  const selectedFinish = { categoryId: 'interior-walls', serviceId: 'satine', surfaceSqm: null, roomCount: null }
  const payload = createQuoteRequestPayload({
    values, measurementMode: 'unknown', rooms: [], roomCounts: { chambre: '3', salon: '1', cuisine: '', 'salle-de-bain': '2', autre: '0', otherType: '' },
    requestedServices: ['murs'], preferredAvailability: '', photos: [], estimateLines: [selectedFinish],
    estimatedTotalDA: 99999, estimateNeedsQuote: false,
  })
  assert.deepEqual(payload.rooms, [])
  assert.equal(payload.roomCounts.chambre, 3)
  assert.equal(payload.estimatedTotalDA, 0)
  assert.equal(payload.estimateNeedsQuote, true)
  assert.deepEqual(payload.projectItems, [selectedFinish])
})

test('visit requests retain availability and never confirm or price an appointment', () => {
  const selectedFinish = { categoryId: 'floors', serviceId: 'epoxy-industriel', surfaceSqm: null, roomCount: null }
  const payload = createQuoteRequestPayload({
    values, measurementMode: 'visit', rooms: [], roomCounts: {}, requestedServices: ['plafond'],
    preferredAvailability: 'En semaine après 16 h', photos: [], estimateLines: [selectedFinish],
    estimatedTotalDA: 15000, estimateNeedsQuote: false,
  })
  assert.equal(payload.status, 'visit_pending')
  assert.equal(payload.preferredAvailability, 'En semaine après 16 h')
  assert.equal(payload.estimatedTotalDA, 0)
  assert.equal(payload.estimateNeedsQuote, true)
  assert.deepEqual(payload.projectItems, [selectedFinish])
})
