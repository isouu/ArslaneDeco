const test = require('node:test')
const assert = require('node:assert/strict')
const estimator = require('../../shared/estimator-catalog.json')
const QuoteRequest = require('../models/QuoteRequest')
const requestsRouter = require('./requests')

const base = {
  firstName: 'Lina', lastName: 'Benali', phone: '0550123456', wilaya: 'Oran', address: 'Centre',
  propertyType: 'appartement', projectDetails: '', photos: [],
}

test('API preserves separate known room surfaces and does not derive areas from dimensions', () => {
  const walls = estimator.categories.find(({ id }) => id === 'interior-walls')
  const wallFinish = walls.finishes.find(({ serviceId }) => serviceId === 'preparation-murs')
  const ceilings = estimator.categories.find(({ id }) => id === 'ceilings')
  const ceilingFinish = ceilings.finishes[0]
  const floors = estimator.categories.find(({ id }) => id === 'floors')
  const floorFinish = floors.finishes[0]
  const request = requestsRouter.normalizeRequestPayload({
    ...base, measurementMode: 'known', requestedServices: ['murs', 'plafond', 'sol'],
    rooms: [
      { type: 'chambre', name: 'Chambre 1', surfaceSqm: 15, services: ['murs', 'plafond'] },
      { type: 'chambre', name: 'Chambre 2', surfaceSqm: 12, services: ['murs'] },
      { type: 'salon', name: 'Salon', surfaceSqm: null, services: ['sol'] },
    ],
    projectItems: [
      { categoryId: walls.id, categoryLabel: walls.label, serviceId: wallFinish.serviceId,
        serviceName: wallFinish.name, technicalName: wallFinish.technicalName, measurementType: 'sqm', surfaceSqm: 27, roomCount: 2 },
      { categoryId: ceilings.id, categoryLabel: ceilings.label, serviceId: ceilingFinish.serviceId,
        serviceName: ceilingFinish.name, technicalName: ceilingFinish.technicalName, measurementType: 'sqm', surfaceSqm: 15, roomCount: 1 },
      { categoryId: floors.id, categoryLabel: floors.label, serviceId: floorFinish.serviceId,
        serviceName: floorFinish.name, technicalName: floorFinish.technicalName, measurementType: 'sqm', surfaceSqm: null, roomCount: 1 },
    ],
    services: [wallFinish.name, ceilingFinish.name, floorFinish.name],
  })
  assert.deepEqual(request.rooms.map(({ name, type, surfaceSqm, services }) => ({ name, type, surfaceSqm, services })), [
    { name: 'Chambre 1', type: 'chambre', surfaceSqm: 15, services: ['murs', 'plafond'] },
    { name: 'Chambre 2', type: 'chambre', surfaceSqm: 12, services: ['murs'] },
    { name: 'Salon', type: 'salon', surfaceSqm: null, services: ['sol'] },
  ])
  assert.equal(request.projectItems[0].surfaceSqm, 27)
  assert.equal(request.projectItems[0].subtotalDA, 14850)
  assert.equal(request.projectItems[2].surfaceSqm, null)
  assert.equal(request.projectItems[2].subtotalDA, null)
  assert.equal(request.projectItems[2].quoteRequired, true)
  const storedRequest = new QuoteRequest({ rooms: request.rooms })
  assert.deepEqual(storedRequest.rooms.map(({ name, surfaceSqm }) => ({ name, surfaceSqm })), [
    { name: 'Chambre 1', surfaceSqm: 15 },
    { name: 'Chambre 2', surfaceSqm: 12 },
    { name: 'Salon', surfaceSqm: null },
  ])
  assert.equal(QuoteRequest.schema.path('rooms').schema.path('length'), undefined)
  assert.equal(request.status, 'new')

  const invalidSurface = requestsRouter.normalizeRequestPayload({
    ...base, measurementMode: 'known', requestedServices: ['murs'],
    rooms: [{ type: 'chambre', name: 'Chambre 1', surfaceSqm: 0, services: ['murs'] }],
    projectItems: [{ categoryId: walls.id, categoryLabel: walls.label, serviceId: wallFinish.serviceId,
      serviceName: wallFinish.name, technicalName: wallFinish.technicalName, measurementType: 'sqm', surfaceSqm: null, roomCount: 1 }],
    services: [wallFinish.name],
  })
  assert.equal(invalidSurface, null)

  const tooLargeSurface = requestsRouter.normalizeRequestPayload({
    ...base, measurementMode: 'known', requestedServices: ['murs'],
    rooms: [{ type: 'chambre', name: 'Chambre 1', surfaceSqm: estimator.estimateLimits.surfaceSqmMax + 1, services: ['murs'] }],
    projectItems: [], services: ['Murs'],
  })
  assert.equal(tooLargeSurface, null)
})

test('API stores room counts for unknown dimensions without accepting an area or price', () => {
  const category = estimator.categories.find(({ id }) => id === 'interior-walls')
  const finish = category.finishes.find(({ serviceId }) => serviceId === 'satine')
  const request = requestsRouter.normalizeRequestPayload({
    ...base, measurementMode: 'unknown', rooms: [], roomCounts: { chambre: 3, salon: 1, cuisine: 1, 'salle-de-bain': 2, autre: 0 },
    requestedServices: ['murs', 'plafond'], services: ['Murs', 'Plafond'], projectItems: [{
      categoryId: category.id, serviceId: finish.serviceId, measurementType: 'rooms', surfaceSqm: null, roomCount: null,
    }],
  })
  assert.equal(request.estimatedTotalDA, 0)
  assert.equal(request.estimateNeedsQuote, true)
  assert.equal(request.rooms.length, 0)
  assert.equal(request.roomCounts.chambre, 3)
  assert.equal(request.projectItems[0].serviceId, finish.serviceId)
  assert.equal(request.services[0], `${category.label} — ${finish.displayName || finish.name}`)
  assert.equal(request.status, 'new')
})

test('API records site-visit requests as pending, not confirmed appointments', () => {
  const category = estimator.categories.find(({ id }) => id === 'floors')
  const finish = category.finishes[0]
  const request = requestsRouter.normalizeRequestPayload({
    ...base, measurementMode: 'visit', rooms: [], roomCounts: {}, requestedServices: ['sol'],
    services: ['Sol'], projectItems: [{
      categoryId: category.id, serviceId: finish.serviceId, measurementType: 'rooms', surfaceSqm: null, roomCount: null,
    }], preferredAvailability: 'En semaine après 16 h',
  })
  assert.equal(request.status, 'visit_pending')
  assert.equal(request.preferredAvailability, 'En semaine après 16 h')
  assert.equal(request.estimatedTotalDA, 0)
  assert.equal(request.estimateNeedsQuote, true)
  assert.equal(request.projectItems[0].serviceId, finish.serviceId)
})
