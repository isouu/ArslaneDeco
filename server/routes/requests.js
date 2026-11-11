const express = require('express')
const { createHash, randomBytes, timingSafeEqual } = require('crypto')
const mongoose = require('mongoose')
const Client = require('../models/Client')
const QuoteRequest = require('../models/QuoteRequest')
const Invoice = require('../models/Invoice')
const auth = require('../middleware/auth')
const estimatorCatalog = require('../../shared/estimator-catalog.json')

const router = express.Router()
const requestStatuses = ['new', 'contacted', 'completed']
const estimatorCategories = new Map(estimatorCatalog.categories.map((category) => [category.id, category]))
const maxProjectItems = estimatorCatalog.categories.reduce(
  (total, category) => total + category.finishes.length,
  0,
)
const propertyTypeValues = new Set(estimatorCatalog.propertyTypes.map((propertyType) => propertyType.value))
const hashEditToken = (token) => createHash('sha256').update(token).digest('hex')
const fingerprint = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const duplicateWindowMs = 15 * 60 * 1000

const getRequestFingerprints = (payload) => {
  const items = payload.projectItems.map((item) => ({
    categoryId: item.categoryId,
    serviceId: item.serviceId,
    surfaceSqm: item.surfaceSqm,
    roomCount: item.roomCount,
    assignedRooms: (item.assignedRooms || [])
      .map(({ name, type, surfaceSqm }) => ({ name, type, surfaceSqm }))
      .sort((a, b) => `${a.type}:${a.name}`.localeCompare(`${b.type}:${b.name}`)),
  })).sort((a, b) => `${a.categoryId}:${a.serviceId}`.localeCompare(`${b.categoryId}:${b.serviceId}`))
  const services = [...payload.services].map((service) => service.trim().toLowerCase()).sort()
  const requestFingerprint = fingerprint({
    phone: payload.phone,
    firstName: payload.firstName.toLowerCase(),
    lastName: payload.lastName.toLowerCase(),
    wilaya: payload.wilaya.toLowerCase(),
    address: payload.address.toLowerCase(),
    propertyType: payload.propertyType,
    projectDetails: payload.projectDetails.toLowerCase().replace(/\s+/g, ' ').trim(),
    items,
    services,
    measurementMode: payload.measurementMode,
    serviceType: payload.serviceType,
    rooms: payload.rooms,
    roomCounts: payload.roomCounts,
    requestedServices: payload.requestedServices,
    preferredAvailability: payload.preferredAvailability,
    photos: payload.photos,
  })
  const duplicateSignature = fingerprint({
    phone: payload.phone,
    propertyType: payload.propertyType,
    measurementMode: payload.measurementMode,
    roomCounts: payload.roomCounts,
    rooms: payload.rooms.map((room) => ({ type: room.type, name: room.name, surfaceSqm: room.surfaceSqm, services: room.services })),
    services: payload.projectItems.length
      ? payload.projectItems.map((item) => [
        item.categoryId,
        item.serviceId,
        JSON.stringify((item.assignedRooms || [])
          .map(({ name, type, surfaceSqm }) => ({ name, type, surfaceSqm }))
          .sort((a, b) => `${a.type}:${a.name}`.localeCompare(`${b.type}:${b.name}`))),
      ].join(':')).sort()
      : services,
    serviceType: payload.serviceType,
  })
  return { requestFingerprint, duplicateSignature }
}

const emitAdminEvent = (req, event, request) => {
  if (!request) return
  const payload = typeof request.toObject === 'function' ? request.toObject() : { ...request }
  for (const privateField of ['editTokenHash', 'submissionKey', 'requestFingerprint', 'duplicateSignature', 'duplicateWindowKey']) {
    delete payload[privateField]
  }
  req.app.get('io')?.to('admins').emit(event, payload)
}

const flagPotentialDuplicate = async (req, existingRequest) => {
  const fingerprints = getRequestFingerprints(existingRequest)
  const request = await QuoteRequest.findByIdAndUpdate(
    existingRequest._id,
    {
      $set: {
        potentialDuplicate: true,
        duplicateDetectedAt: new Date(),
        duplicateReviewedAt: null,
        requestFingerprint: existingRequest.requestFingerprint || fingerprints.requestFingerprint,
        duplicateSignature: existingRequest.duplicateSignature || fingerprints.duplicateSignature,
      },
      $inc: { duplicateAttemptCount: 1 },
    },
    { new: true },
  ).populate('client', 'firstName lastName phone')
  emitAdminEvent(req, 'admin:request-updated', request)
  return request
}

const normalizeProjectItems = (items, allowUnmeasured = false, knownRooms = null) => {
  if (Array.isArray(items) && items.length === 0) return []
  if (!Array.isArray(items) || items.length > maxProjectItems) {
    return null
  }

  const seenFinishes = new Set()
  const normalizedItems = []

  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const category = estimatorCategories.get(item.categoryId)
    const finish = category?.finishes.find((option) => option.serviceId === item.serviceId)
    const finishKey = `${item.categoryId}:${item.serviceId}`
    if (!category || !finish || seenFinishes.has(finishKey)) return null
    seenFinishes.add(finishKey)

    const rateDAperSqm = estimatorCatalog.ratesDAperSqm[finish.serviceId] ?? null
    let assignedRooms = []
    let surfaceSqm = item.surfaceSqm ?? null
    let roomCount = item.roomCount ?? null
    if (knownRooms !== null) {
      if (
        item.measurementType !== 'sqm' ||
        !Array.isArray(item.assignedRooms) ||
        item.assignedRooms.length < 1 ||
        item.assignedRooms.length > knownRooms.length
      ) return null
      const selectedRoomIds = item.assignedRooms.map((room) => room?.roomId)
      if (
        selectedRoomIds.some((roomId) => typeof roomId !== 'string' || !roomId.trim()) ||
        new Set(selectedRoomIds).size !== selectedRoomIds.length
      ) return null
      const roomsById = new Map(knownRooms.map((room) => [room.id, room]))
      const selectedRooms = selectedRoomIds.map((roomId) => roomsById.get(roomId))
      if (selectedRooms.some((room) => !room)) return null
      assignedRooms = selectedRooms.map((room) => ({
        roomId: room.id,
        name: room.name,
        type: room.type,
        surfaceSqm: room.surfaceSqm,
      }))
      roomCount = assignedRooms.length
      surfaceSqm = assignedRooms.some((room) => room.surfaceSqm === null)
        ? null
        : Math.round(assignedRooms.reduce((total, room) => total + room.surfaceSqm, 0) * 100) / 100
    } else if (Array.isArray(item.assignedRooms) && item.assignedRooms.length > 0) {
      return null
    }
    const hasSurface = surfaceSqm !== null && surfaceSqm !== undefined
    const hasRoomCount = roomCount !== null && roomCount !== undefined
    if (
      !['sqm', 'rooms'].includes(item.measurementType) ||
      (!hasSurface && !hasRoomCount && !allowUnmeasured) ||
      (hasSurface && (!Number.isFinite(surfaceSqm) || surfaceSqm <= estimatorCatalog.estimateLimits.surfaceSqmMin || surfaceSqm > estimatorCatalog.estimateLimits.surfaceSqmMax)) ||
      (hasRoomCount && (!Number.isInteger(roomCount) || roomCount < estimatorCatalog.estimateLimits.roomCountMin || roomCount > estimatorCatalog.estimateLimits.roomCountMax))
    ) return null
    const subtotalDA = rateDAperSqm && surfaceSqm ? Math.round(rateDAperSqm * surfaceSqm) : null

    normalizedItems.push({
      categoryId: category.id,
      categoryLabel: category.label,
      serviceId: finish.serviceId,
      serviceName: finish.displayName || finish.name,
      technicalName: finish.technicalName,
      measurementType: item.measurementType,
      surfaceSqm,
      roomCount,
      assignedRooms,
      rateDAperSqm,
      subtotalDA,
      quoteRequired: subtotalDA === null,
    })
  }

  return normalizedItems
}

const normalizeRooms = (rooms) => {
  if (!Array.isArray(rooms) || rooms.length < 1 || rooms.length > 40) return null
  const allowedTypes = new Set(['chambre', 'salon', 'cuisine', 'salle-de-bain', 'autre'])
  const allowedServices = new Set(['murs', 'plafond', 'sol'])
  const normalized = []
  const seenRoomIds = new Set()
  for (const [index, room] of rooms.entries()) {
    const id = room?.id === undefined ? `room-${index + 1}` : room.id
    // Les services par pièce ne sont plus obligatoires (le client choisit des catégories à la place).
    if (!room || typeof id !== 'string' || !id.trim() || id.length > 100 || seenRoomIds.has(id) ||
      !allowedTypes.has(room.type) || typeof room.name !== 'string' || !room.name.trim() || room.name.length > 60 ||
      (room.surfaceSqm !== null && room.surfaceSqm !== undefined && (!Number.isFinite(room.surfaceSqm) || room.surfaceSqm <= estimatorCatalog.estimateLimits.surfaceSqmMin || room.surfaceSqm > estimatorCatalog.estimateLimits.surfaceSqmMax)) ||
      !Array.isArray(room.services) ||
      room.services.some((service) => !allowedServices.has(service)) ||
      new Set(room.services).size !== room.services.length) return null
    seenRoomIds.add(id)
    normalized.push({
      id,
      type: room.type,
      name: room.name.trim(),
      surfaceSqm: room.surfaceSqm ?? null,
      services: room.services,
    })
  }
  return normalized
}

const normalizeRoomCounts = (counts) => {
  if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return null
  const allowedTypes = ['chambre', 'salon', 'cuisine', 'salle-de-bain', 'autre']
  const normalized = {}
  for (const type of allowedTypes) {
    const count = counts[type] ?? 0
    if (!Number.isInteger(count) || count < 0 || count > 100) return null
    normalized[type] = count
  }
  return normalized
}

const normalizeRequestPayload = (body) => {
  const {
    firstName,
    lastName,
    phone,
    wilaya = '',
    address = '',
    services,
    projectItems,
    propertyType,
    language,
    projectDetails = '',
    measurementMode: requestedMeasurementMode,
    serviceType = 'supply-and-installation',
    rooms,
    roomCounts,
    otherRoomType = '',
    requestedServices = [],
    preferredAvailability = '',
    photos = [],
  } = body || {}
  const normalizedLanguage = ['fr', 'ar'].includes((language || '').toLowerCase()) ? (language || '').toLowerCase() : 'fr'
  const measurementMode = requestedMeasurementMode || 'known'
  const usesNewMeasurementFlow = requestedMeasurementMode !== undefined
  const normalizedRooms = usesNewMeasurementFlow && measurementMode === 'known' ? normalizeRooms(rooms) : []
  const normalizedProjectItems = projectItems === undefined ? [] : normalizeProjectItems(
    projectItems,
    usesNewMeasurementFlow && measurementMode !== 'known',
    usesNewMeasurementFlow && measurementMode === 'known' && normalizedRooms ? normalizedRooms : null,
  )
  const normalizedRoomCounts = usesNewMeasurementFlow && measurementMode === 'unknown' ? normalizeRoomCounts(roomCounts) : {}
  // requestedServices peut être vide : les services sont déduits des catégories choisies.
  const validRequestedServices = Array.isArray(requestedServices) &&
    requestedServices.length <= 3 && requestedServices.every((service) => ['murs', 'plafond', 'sol'].includes(service)) &&
    new Set(requestedServices).size === requestedServices.length
  const validPhotos = Array.isArray(photos) && photos.length <= 3 &&
    photos.every((photo) => typeof photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z\d+/]+=*$/i.test(photo) && photo.length <= 1_100_000) &&
    photos.reduce((total, photo) => total + photo.length, 0) <= 3_300_000
  let normalizedAvailability = ''
  if (typeof preferredAvailability === 'string') normalizedAvailability = preferredAvailability.trim()

  if (
    typeof firstName !== 'string' ||
    typeof lastName !== 'string' ||
    typeof phone !== 'string' ||
    typeof wilaya !== 'string' ||
    !['fr', 'ar'].includes(normalizedLanguage) ||
    typeof address !== 'string' ||
    (propertyType !== undefined &&
      (typeof propertyType !== 'string' || !propertyTypeValues.has(propertyType))) ||
    typeof projectDetails !== 'string' ||
    !['known', 'unknown', 'visit'].includes(measurementMode) ||
    !['supply-and-installation', 'installation-only'].includes(serviceType) ||
    (usesNewMeasurementFlow && (!validRequestedServices || !validPhotos || typeof otherRoomType !== 'string' || otherRoomType.length > 60)) ||
    (usesNewMeasurementFlow && measurementMode === 'known' && !normalizedRooms) ||
    (usesNewMeasurementFlow && measurementMode === 'unknown' && (!normalizedRoomCounts || Object.values(normalizedRoomCounts).every((count) => count === 0) || !otherRoomType.trim() && normalizedRoomCounts.autre > 0)) ||
    (usesNewMeasurementFlow && measurementMode !== 'known' && normalizedProjectItems?.some((item) => item.surfaceSqm !== null || item.roomCount !== null)) ||
    (usesNewMeasurementFlow && measurementMode === 'visit' && (!normalizedAvailability || normalizedAvailability.length > 250 || typeof address !== 'string' || !address.trim())) ||
    !firstName.trim() ||
    !lastName.trim() ||
    !/^\d{10}$/.test(phone.trim()) ||
    !Array.isArray(services) ||
    services.length === 0 ||
    services.length > 20 ||
    services.some((service) => typeof service !== 'string' || !service.trim() || service.length > 250) ||
    normalizedProjectItems === null ||
    (projectItems !== undefined && !wilaya.trim()) ||
    wilaya.length > 120 ||
    address.length > 250 ||
    projectDetails.length > 5000
  ) {
    return null
  }

  return {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: phone.trim(),
    wilaya: wilaya.trim(),
    address: address.trim(),
    propertyType: propertyType || '',
    services: normalizedProjectItems.length
      ? normalizedProjectItems.map((item) => `${item.categoryLabel} — ${item.serviceName}`)
      : services.map((service) => service.trim()),
    projectItems: normalizedProjectItems,
    measurementMode,
    serviceType,
    rooms: normalizedRooms || [],
    roomCounts: normalizedRoomCounts || {},
    otherRoomType: typeof otherRoomType === 'string' ? otherRoomType.trim() : '',
    requestedServices: usesNewMeasurementFlow ? requestedServices : [],
    preferredAvailability: normalizedAvailability,
    photos: usesNewMeasurementFlow ? photos : [],
    estimatedTotalDA: usesNewMeasurementFlow && measurementMode !== 'known' ? 0 : normalizedProjectItems.reduce((total, item) => total + (item.subtotalDA || 0), 0),
    estimateNeedsQuote: usesNewMeasurementFlow && measurementMode !== 'known' ? true : normalizedProjectItems.some((item) => item.quoteRequired),
    status: usesNewMeasurementFlow && measurementMode === 'visit' ? 'visit_pending' : 'new',
    language: normalizedLanguage,
    projectDetails: projectDetails.trim(),
  }
}

router.post('/', async (req, res) => {
  const payload = normalizeRequestPayload(req.body)
  if (!payload) {
    return res.status(400).json({ message: 'Vérifiez les informations de votre demande.' })
  }

  const submissionKey = req.get('Idempotency-Key') || ''
  if (submissionKey && !/^[a-f\d-]{16,128}$/i.test(submissionKey)) {
    return res.status(400).json({ message: 'Clé de soumission invalide.' })
  }
  const { requestFingerprint, duplicateSignature } = getRequestFingerprints(payload)
  const duplicateWindowKey = fingerprint(`${duplicateSignature}:${Math.floor(Date.now() / duplicateWindowMs)}`)
  const editToken = randomBytes(32).toString('hex')
  try {
    if (submissionKey) {
      const replay = await QuoteRequest.findOne({ submissionKey }).select('_id requestFingerprint')
      if (replay) {
        if (replay.requestFingerprint !== requestFingerprint) {
          return res.status(409).json({ message: 'Cette clé de soumission a déjà été utilisée pour une autre demande.' })
        }
        return res.status(200).json({ id: replay._id, duplicate: true, idempotentReplay: true })
      }
    }

    const recentCandidates = await QuoteRequest.find({
      phone: payload.phone,
      propertyType: payload.propertyType,
      createdAt: { $gte: new Date(Date.now() - duplicateWindowMs) },
    }).sort({ createdAt: -1 }).limit(25)
    const normalizedServices = payload.services.map((service) => service.toLowerCase()).sort()
    const recentDuplicate = recentCandidates.find((candidate) => {
      if (candidate.duplicateSignature === duplicateSignature) return true
      const candidateServices = (candidate.services || []).map((service) => service.toLowerCase()).sort()
      return (candidate.serviceType || 'supply-and-installation') === payload.serviceType &&
        candidateServices.length === normalizedServices.length &&
        candidateServices.every((service, index) => service === normalizedServices[index])
    })
    if (recentDuplicate) {
      const flaggedRequest = await flagPotentialDuplicate(req, recentDuplicate)
      return res.status(200).json({ id: flaggedRequest._id, duplicate: true })
    }

    let client
    try {
      client = await Client.findOneAndUpdate(
        { phone: payload.phone },
        {
          $set: {
            firstName: payload.firstName,
            lastName: payload.lastName,
          },
          $setOnInsert: { phone: payload.phone },
        },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      )
    } catch (clientError) {
      if (clientError.code !== 11000) throw clientError
      client = await Client.findOne({ phone: payload.phone })
      if (!client) throw clientError
    }

    const quoteRequest = await QuoteRequest.create({
      ...payload,
      editTokenHash: hashEditToken(editToken),
      submissionKey: submissionKey || undefined,
      requestFingerprint,
      duplicateSignature,
      duplicateWindowKey,
      client: client._id,
    })

    await quoteRequest.populate('client', 'firstName lastName phone')
    emitAdminEvent(req, 'admin:request-created', quoteRequest)

    return res.status(201).json({
      message: 'Votre demande de devis a bien été envoyée.',
      id: quoteRequest._id,
      editToken,
    })
  } catch (error) {
    if (error.code === 11000) {
      const replay = submissionKey ? await QuoteRequest.findOne({ submissionKey }).select('_id requestFingerprint') : null
      if (replay) {
        if (replay.requestFingerprint !== requestFingerprint) {
          return res.status(409).json({ message: 'Cette clé de soumission a déjà été utilisée pour une autre demande.' })
        }
        return res.status(200).json({ id: replay._id, duplicate: true, idempotentReplay: true })
      }

      const sameWindowRequest = await QuoteRequest.findOne({ duplicateWindowKey }).select('_id')
      if (sameWindowRequest) {
        const flaggedRequest = await flagPotentialDuplicate(req, sameWindowRequest)
        return res.status(200).json({ id: flaggedRequest._id, duplicate: true })
      }
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Certaines informations de votre demande sont invalides ou trop longues.' })
    }
    console.error('Impossible d’enregistrer la demande de devis :', error)
    return res.status(500).json({ message: 'Impossible d’enregistrer votre demande pour le moment.' })
  }
})

router.patch('/:id', async (req, res) => {
  const { id } = req.params
  const editToken = req.get('X-Request-Edit-Token')
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Identifiant de demande invalide.' })
  }
  if (typeof editToken !== 'string' || !/^[a-f\d]{64}$/i.test(editToken)) {
    return res.status(403).json({ message: 'La modification de cette demande n’est pas autorisée.' })
  }

  const payload = normalizeRequestPayload(req.body)
  if (!payload || !Array.isArray(req.body?.projectItems) || (payload.measurementMode === 'known' && !payload.projectItems.length)) {
    return res.status(400).json({ message: 'Vérifiez les informations de votre demande.' })
  }

  try {
    const quoteRequest = await QuoteRequest.findById(id).select('+editTokenHash')
    const submittedHash = hashEditToken(editToken)
    if (
      !quoteRequest?.editTokenHash ||
      !timingSafeEqual(Buffer.from(quoteRequest.editTokenHash), Buffer.from(submittedHash))
    ) {
      return res.status(403).json({ message: 'La modification de cette demande n’est pas autorisée.' })
    }

    const client = await Client.findOneAndUpdate(
      { phone: payload.phone },
      {
        $set: {
          firstName: payload.firstName,
          lastName: payload.lastName,
        },
        $setOnInsert: { phone: payload.phone },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
    const { requestFingerprint, duplicateSignature } = getRequestFingerprints(payload)
    quoteRequest.set({
      ...payload,
      status: payload.measurementMode === 'visit'
        ? 'visit_pending'
        : quoteRequest.status === 'visit_pending' ? 'new' : quoteRequest.status,
      requestFingerprint,
      duplicateSignature,
      client: client._id,
    })
    await quoteRequest.save()
    await quoteRequest.populate('client', 'firstName lastName phone')
    emitAdminEvent(req, 'admin:request-updated', quoteRequest)

    return res.json({ message: 'Votre demande a bien été mise à jour.' })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Certaines informations de votre demande sont invalides ou trop longues.' })
    }
    console.error('Impossible de modifier la demande de devis :', error)
    return res.status(500).json({ message: 'Impossible de modifier votre demande pour le moment.' })
  }
})

router.get('/', auth, async (_req, res) => {
  try {
    const requests = await QuoteRequest.find()
      .populate('client', 'firstName lastName phone')
      .sort({ createdAt: -1 })
      .lean()
    const requestIds = requests.map((request) => request._id)
    const invoices = requestIds.length
      ? await Invoice.find({ request: { $in: requestIds } }).select('_id request paymentStatus').lean()
      : []
    const invoicesByRequest = new Map()
    for (const invoice of invoices) {
      const key = String(invoice.request)
      const current = invoicesByRequest.get(key)
      if (!current || invoice.paymentStatus === 'paid') {
        invoicesByRequest.set(key, invoice)
      }
    }
    const requestsWithPaymentStatus = requests.map((request) => {
      const invoice = invoicesByRequest.get(String(request._id))
      return {
        ...request,
        invoiceId: invoice?._id || null,
        paymentStatus: invoice?.paymentStatus || 'unpaid',
      }
    })
    const unreadCount = requestsWithPaymentStatus.filter((request) => !request.isRead).length
    return res.json({ requests: requestsWithPaymentStatus, unreadCount })
  } catch (error) {
    console.error('Impossible de charger les demandes de devis :', error)
    return res.status(500).json({ message: 'Impossible de charger les demandes pour le moment.' })
  }
})

router.patch('/:id/read', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Identifiant de demande invalide.' })
  }

  try {
    const request = await QuoteRequest.findByIdAndUpdate(
      req.params.id,
      { $set: { isRead: true } },
      { new: true },
    ).populate('client', 'firstName lastName phone')
    if (!request) return res.status(404).json({ message: 'Demande de devis introuvable.' })
    emitAdminEvent(req, 'admin:request-updated', request)
    return res.json({ request })
  } catch (error) {
    console.error('Impossible de marquer la demande comme lue :', error)
    return res.status(500).json({ message: 'Impossible de mettre à jour la demande pour le moment.' })
  }
})

router.patch('/:id/status', auth, async (req, res) => {
  const { id } = req.params
  const { status } = req.body || {}
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Identifiant de demande invalide.' })
  }
  if (!requestStatuses.includes(status)) {
    return res.status(400).json({ message: 'Statut de demande invalide.' })
  }

  try {
    const request = await QuoteRequest.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    ).populate('client', 'firstName lastName phone')
    if (!request) {
      return res.status(404).json({ message: 'Demande de devis introuvable.' })
    }
    emitAdminEvent(req, 'admin:request-updated', request)
    return res.json({ request })
  } catch (error) {
    console.error('Impossible de modifier le statut de la demande :', error)
    return res.status(500).json({ message: 'Impossible de modifier le statut pour le moment.' })
  }
})

router.patch('/:id/duplicate-review', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Identifiant de demande invalide.' })
  }

  try {
    const request = await QuoteRequest.findByIdAndUpdate(
      req.params.id,
      { $set: { potentialDuplicate: false, duplicateReviewedAt: new Date() } },
      { new: true, runValidators: true },
    ).populate('client', 'firstName lastName phone')
    if (!request) return res.status(404).json({ message: 'Demande de devis introuvable.' })
    emitAdminEvent(req, 'admin:request-updated', request)
    return res.json({ request })
  } catch (error) {
    console.error('Impossible de marquer la demande comme vérifiée :', error)
    return res.status(500).json({ message: 'Impossible de mettre à jour la demande pour le moment.' })
  }
})

router.normalizeRequestPayload = normalizeRequestPayload
module.exports = router