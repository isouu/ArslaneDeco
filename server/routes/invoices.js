const express = require('express')
const mongoose = require('mongoose')
const { createHash } = require('crypto')
const Client = require('../models/Client')
const Invoice = require('../models/Invoice')
const InvoiceCounter = require('../models/InvoiceCounter')
const QuoteRequest = require('../models/QuoteRequest')
const auth = require('../middleware/auth')
const estimatorCatalog = require('../../shared/estimator-catalog.json')
const { calculateInvoiceTotals } = require('../utils/invoiceTotals.cjs')

const router = express.Router()

const catalogServices = new Map(
  estimatorCatalog.categories.flatMap((category) => category.finishes.map((service) => [
    service.serviceId,
    { ...service, categoryLabel: category.label },
  ])),
)

const parseFiniteNumber = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NaN
  if (typeof value !== 'string' || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) return Number.NaN
  const number = Number(value)
  return Number.isFinite(number) ? number : Number.NaN
}

const fingerprintPayload = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')

const allocateInvoiceNumber = async (year) => {
  const counterId = `invoice-${year}`
  const existingNumbers = await Invoice.find({ invoiceNumber: { $regex: `^${year}-` } })
    .select('invoiceNumber')
    .lean()
  const highestExisting = existingNumbers.reduce((highest, invoice) => {
    const match = invoice.invoiceNumber.match(new RegExp(`^${year}-(\\d+)$`))
    return match ? Math.max(highest, Number(match[1])) : highest
  }, 0)

  await InvoiceCounter.findOneAndUpdate(
    { _id: counterId },
    { $max: { sequence: highestExisting } },
    { upsert: true, new: true },
  )
  const counter = await InvoiceCounter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { sequence: 1 } },
    { new: true },
  )
  return `${year}-${String(counter.sequence).padStart(3, '0')}`
}

const parseInvoiceDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

router.get('/', auth, async (_req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate('client', 'firstName lastName phone email address')
      .sort({ createdAt: -1 })

    for (const invoice of invoices) {
      if (invoice.invoiceNumber && invoice.clientSnapshot?.firstName && invoice.lineItems?.length) continue
      const client = invoice.clientSnapshot?.firstName
        ? invoice.clientSnapshot
        : invoice.client
      if (!client) {
        console.error(`La facture ${invoice._id} ne possède aucun client associé.`)
        continue
      }

      if (!invoice.invoiceNumber) {
        invoice.invoiceNumber = await allocateInvoiceNumber(
          new Date(invoice.issueDate || invoice.createdAt).getUTCFullYear(),
        )
      }
      if (!invoice.issueDate) invoice.issueDate = invoice.createdAt || new Date()
      if (!invoice.clientSnapshot?.firstName) {
        invoice.clientSnapshot = {
          firstName: client.firstName,
          lastName: client.lastName,
          phone: client.phone,
          email: client.email || '',
          address: client.address || '',
        }
      }
      if (!invoice.lineItems?.length) {
        invoice.lineItems = [{
          description: invoice.description,
          quantity: 1,
          unit: 'forfait',
          unitPrice: invoice.amount,
          lineTotal: invoice.amount,
        }]
      }
      if (!invoice.paymentStatus) invoice.paymentStatus = 'unpaid'
      await invoice.save()
    }
    return res.json({ invoices })
  } catch (error) {
    console.error('Impossible de charger les factures :', error)
    return res.status(500).json({ message: 'Impossible de charger les factures pour le moment.' })
  }
})

router.post('/', auth, async (req, res) => {
  const {
    clientId,
    description,
    lineItems,
    issueDate,
    dueDate = null,
    paymentNotes = '',
    requestId = null,
    depositAmount = 0,
  } = req.body || {}
  const idempotencyKey = req.get('Idempotency-Key') || ''
  const normalizedRequestId = requestId || null
  const parsedIssueDate = parseInvoiceDate(issueDate)
  const parsedDueDate = dueDate === null ? null : parseInvoiceDate(dueDate)
  const depositInput = depositAmount === '' ? 0 : parseFiniteNumber(depositAmount)
  const parsedDepositAmount = Number.isFinite(depositInput)
    ? Math.round((depositInput + Number.EPSILON) * 100) / 100
    : Number.NaN
  const normalizedItems = Array.isArray(lineItems)
    ? lineItems.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null
      const quantity = parseFiniteNumber(item.quantity)
      const pricingMode = item.pricingMode || 'standard'
      const pricingMethod = item.pricingMethod || (pricingMode === 'wall-preparation' ? 'per-sqm' : 'simple')
      const pricingType = item.pricingType || 'unit'
      const unitPrice = item.unitPrice === '' || item.unitPrice === undefined || item.unitPrice === null
        ? Number.NaN
        : parseFiniteNumber(item.unitPrice)
      const fixedTotal = item.fixedTotal === '' || item.fixedTotal === undefined || item.fixedTotal === null
        ? Number.NaN
        : parseFiniteNumber(item.fixedTotal)
      const labourCost = item.labourCost === '' || item.labourCost === undefined || item.labourCost === null
        ? 0
        : parseFiniteNumber(item.labourCost)
      const serviceId = item.serviceId == null || item.serviceId === ''
        ? null
        : typeof item.serviceId === 'string'
          ? item.serviceId.trim()
          : Number.NaN
      const materialsAreValid = item.materials === undefined || Array.isArray(item.materials)
      const materials = (Array.isArray(item.materials) ? item.materials : [])
        .filter((material) => material && typeof material.name === 'string' && material.name.trim())
        .map((material) => ({
          name: material.name.trim(),
          quantity: parseFiniteNumber(material.quantity),
          unit: typeof material.unit === 'string' && material.unit.trim() ? material.unit.trim() : 'pièce',
          unitPrice: parseFiniteNumber(material.unitPrice),
        }))
      return {
        description: typeof item.description === 'string' ? item.description.trim() : '',
        categoryId: typeof item.categoryId === 'string' ? item.categoryId.trim() : '',
        quantity,
        unit: typeof item.unit === 'string' && item.unit.trim() ? item.unit.trim() : 'forfait',
        unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
        serviceId,
        isCustom: item.isCustom === undefined ? !serviceId : item.isCustom,
        pricingMode,
        pricingMethod,
        pricingType,
        supplyMode: item.supplyMode || 'supply-and-installation',
        fixedTotal: Number.isFinite(fixedTotal) ? fixedTotal : 0,
        unitPriceInputValid: Number.isFinite(unitPrice),
        fixedTotalInputValid: Number.isFinite(fixedTotal),
        materials,
        materialsInputValid: materialsAreValid,
        materialsInputCount: Array.isArray(item.materials) ? item.materials.length : 0,
        materialsRowsValid: materials.every((material) =>
          Number.isFinite(material.quantity) && material.quantity > 0 &&
          material.quantity <= 100000 && material.unit.length <= 30 &&
          Number.isFinite(material.unitPrice) && material.unitPrice >= 0),
        labourCost,
      }
    })
    : []
  const validItems = normalizedItems.filter(Boolean)
  const calculatedTotals = calculateInvoiceTotals(validItems)
  const savedItems = validItems.map((item, index) => {
    const {
      unitPriceInputValid: _unitPriceInputValid,
      fixedTotalInputValid: _fixedTotalInputValid,
      materialsInputValid: _materialsInputValid,
      materialsInputCount: _materialsInputCount,
      materialsRowsValid: _materialsRowsValid,
      ...persistedItem
    } = item
    return { ...persistedItem, ...calculatedTotals.lines[index] }
  })
  const { subtotal, amount: parsedAmount } = calculatedTotals
  const remainingBalance = Number.isFinite(parsedDepositAmount)
    ? Math.round((parsedAmount - parsedDepositAmount + Number.EPSILON) * 100) / 100
    : Number.NaN
  const normalizedDescription = typeof description === 'string' && description.trim()
    ? description.trim()
    : validItems.map((item) => item.description).join('\n')
  if (
    !mongoose.isValidObjectId(clientId) ||
    !parsedIssueDate ||
    (dueDate !== null && (!parsedDueDate || parsedDueDate < parsedIssueDate)) ||
    (description !== undefined && typeof description !== 'string') ||
    !normalizedDescription ||
    normalizedDescription.length > 5000 ||
    typeof paymentNotes !== 'string' ||
    paymentNotes.length > 2000 ||
    validItems.length < 1 ||
    validItems.length > 100 ||
    normalizedItems.length !== validItems.length ||
    validItems.some((item) =>
      !item ||
      !item.description ||
      item.description.length > 5000 ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 100000 ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice < 0 ||
      item.unit.length > 30 ||
      item.categoryId.length > 120 ||
      !['standard', 'supply-installation', 'wall-preparation'].includes(item.pricingMode) ||
      !['simple', 'detailed', 'per-sqm', 'fixed'].includes(item.pricingMethod) ||
      !['unit', 'fixed'].includes(item.pricingType) ||
      !['supply-and-installation', 'installation-only', 'supply-only'].includes(item.supplyMode) ||
      (item.pricingMode === 'standard' && item.pricingMethod !== 'simple') ||
      (item.pricingMode === 'standard' && item.pricingType !== 'unit') ||
      (item.pricingMode === 'supply-installation' && !['simple', 'detailed'].includes(item.pricingMethod)) ||
      (item.pricingMode === 'wall-preparation' && !['per-sqm', 'fixed'].includes(item.pricingMethod)) ||
      !Number.isFinite(item.fixedTotal) ||
      item.fixedTotal < 0 ||
      !Number.isFinite(item.labourCost) ||
      item.labourCost < 0 ||
      !item.materialsInputValid ||
      !item.materialsRowsValid ||
      item.materialsInputCount > 100 ||
      (item.materials.length === 0 && item.pricingMode === 'supply-installation' && item.pricingMethod === 'detailed' && item.supplyMode === 'supply-only') ||
      item.materials.some((material) => material.name.length > 120) ||
      (item.pricingMode === 'standard' && !item.unitPriceInputValid) ||
      (item.pricingMode === 'wall-preparation' && item.pricingMethod === 'per-sqm' && !item.unitPriceInputValid) ||
      (item.pricingMode === 'wall-preparation' && item.pricingMethod === 'fixed' && !item.fixedTotalInputValid) ||
      (item.pricingMode === 'supply-installation' && item.pricingMethod === 'simple' && item.pricingType === 'unit' && !item.unitPriceInputValid) ||
      (item.pricingMode === 'supply-installation' && item.pricingMethod === 'simple' && item.pricingType === 'fixed' && !item.fixedTotalInputValid) ||
      (item.pricingMode === 'supply-installation' && item.pricingMethod === 'detailed' && !['supply-and-installation', 'installation-only', 'supply-only'].includes(item.supplyMode)) ||
      typeof item.isCustom !== 'boolean' ||
      (item.serviceId !== null && (typeof item.serviceId !== 'string' || !catalogServices.has(item.serviceId))) ||
      (item.serviceId && item.isCustom),
    ) ||
    !Number.isFinite(parsedAmount) ||
    parsedAmount < 1 ||
    !Number.isFinite(parsedDepositAmount) ||
    parsedDepositAmount < 0 ||
    parsedDepositAmount > parsedAmount ||
    remainingBalance < 0 ||
    (normalizedRequestId !== null && !mongoose.isValidObjectId(normalizedRequestId)) ||
    (idempotencyKey && !/^[a-f\d-]{16,128}$/i.test(idempotencyKey))
  ) {
    return res.status(400).json({ message: 'Vérifiez le client, les dates et les lignes de la facture.' })
  }

  try {
    const client = await Client.findById(clientId).lean()
    if (!client) {
      return res.status(404).json({ message: 'Client introuvable.' })
    }
    let linkedRequest = null
    if (normalizedRequestId) {
      linkedRequest = await QuoteRequest.findById(normalizedRequestId).select('client address wilaya propertyType projectDetails createdAt')
      if (!linkedRequest) {
        return res.status(404).json({ message: 'Demande de devis introuvable.' })
      }
      if (!linkedRequest.client.equals(clientId)) {
        return res.status(400).json({ message: 'Le client choisi ne correspond pas à la demande de devis.' })
      }
    }

    const requestSnapshot = linkedRequest ? {
      requestedAt: linkedRequest.createdAt,
      propertyType: linkedRequest.propertyType || '',
      address: linkedRequest.address || '',
      wilaya: linkedRequest.wilaya || '',
      projectDetails: linkedRequest.projectDetails || '',
      language: linkedRequest.language || 'fr',
    } : null
    const requestFingerprint = fingerprintPayload({
      clientId: String(clientId),
      requestId: normalizedRequestId ? String(normalizedRequestId) : null,
      issueDate: parsedIssueDate.toISOString(),
      dueDate: parsedDueDate?.toISOString() || null,
      description: normalizedDescription,
      lineItems: savedItems,
      paymentNotes: paymentNotes.trim(),
      depositAmount: parsedDepositAmount,
    })
    if (idempotencyKey) {
      const priorInvoice = await Invoice.findOne({ idempotencyKey })
      if (priorInvoice) {
        if (priorInvoice.requestFingerprint !== requestFingerprint) {
          return res.status(409).json({ message: 'Cette cl\u00e9 de cr\u00e9ation est d\u00e9j\u00e0 utilis\u00e9e pour une autre facture.' })
        }
        await priorInvoice.populate('client', 'firstName lastName phone email address')
        return res.status(200).json({ invoice: priorInvoice })
      }
    }

    const invoiceYear = parsedIssueDate.getUTCFullYear()
    const invoiceNumber = await allocateInvoiceNumber(invoiceYear)
    const invoice = await Invoice.create({
      invoiceNumber,
      client: clientId,
      clientSnapshot: {
        firstName: client.firstName,
        lastName: client.lastName,
        phone: client.phone,
        email: client.email || '',
        address: client.address || [linkedRequest?.address, linkedRequest?.wilaya].filter(Boolean).join(', '),
        wilaya: linkedRequest?.wilaya || '',
      },
      issueDate: parsedIssueDate,
      dueDate: parsedDueDate,
      description: normalizedDescription,
      lineItems: savedItems,
      subtotal,
      amount: parsedAmount,
      depositAmount: parsedDepositAmount,
      remainingBalance,
      paymentNotes: paymentNotes.trim(),
      request: normalizedRequestId,
      requestLanguage: linkedRequest?.language || 'fr',
      requestSnapshot,
      idempotencyKey: idempotencyKey || undefined,
      requestFingerprint,
    })
    await invoice.populate('client', 'firstName lastName phone email address')
    return res.status(201).json({ invoice })
  } catch (error) {
    if (error.code === 11000 && idempotencyKey) {
      const priorInvoice = await Invoice.findOne({ idempotencyKey })
      if (priorInvoice?.requestFingerprint === fingerprintPayload({
        clientId: String(clientId),
        requestId: normalizedRequestId ? String(normalizedRequestId) : null,
        issueDate: parsedIssueDate?.toISOString(),
        dueDate: parsedDueDate?.toISOString() || null,
        description: normalizedDescription,
        lineItems: savedItems,
        paymentNotes: typeof paymentNotes === 'string' ? paymentNotes.trim() : '',
        depositAmount: parsedDepositAmount,
      })) {
        await priorInvoice.populate('client', 'firstName lastName phone email address')
        return res.status(200).json({ invoice: priorInvoice })
      }
      return res.status(409).json({ message: 'La facture a d\u00e9j\u00e0 \u00e9t\u00e9 enregistr\u00e9e.' })
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Les informations de la facture sont invalides.' })
    }
    console.error('Impossible de créer la facture :', error)
    return res.status(500).json({ message: 'Impossible d’enregistrer la facture pour le moment.' })
  }
})

router.patch('/:id/payment-status', auth, async (req, res) => {
  const { paymentStatus } = req.body || {}
  if (!mongoose.isValidObjectId(req.params.id) || !['paid', 'unpaid'].includes(paymentStatus)) {
    return res.status(400).json({ message: 'Statut de paiement invalide.' })
  }

  try {
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { paymentStatus },
      { new: true, runValidators: true },
    ).populate('client', 'firstName lastName phone email address')
    if (!invoice) return res.status(404).json({ message: 'Facture introuvable.' })
    return res.json({ invoice })
  } catch (error) {
    console.error('Impossible de modifier le statut de paiement :', error)
    return res.status(500).json({ message: 'Impossible de modifier le statut de paiement pour le moment.' })
  }
})

router.delete('/:id', auth, async (req, res) => {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Identifiant de facture invalide.' })
  }

  try {
    const invoice = await Invoice.findByIdAndDelete(id)
    if (!invoice) {
      return res.status(404).json({ message: 'Facture introuvable.' })
    }

    return res.json({ message: 'Facture supprimée.' })
  } catch (error) {
    console.error('Impossible de supprimer la facture :', error)
    return res.status(500).json({ message: 'Impossible de supprimer cette facture pour le moment.' })
  }
})

module.exports = router
