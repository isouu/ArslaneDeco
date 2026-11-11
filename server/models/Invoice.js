const mongoose = require('mongoose')
const invoiceMaterialSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  quantity: { type: Number, required: true, min: 0.01 },
  unit: { type: String, trim: true, maxlength: 30, default: 'pièce' },
  unitPrice: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 },
}, { _id: false })

const invoiceLineItemSchema = new mongoose.Schema({
  serviceId: { type: String, trim: true, maxlength: 120, default: null },
  categoryId: { type: String, trim: true, maxlength: 120, default: '' },
  isCustom: { type: Boolean, default: false },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  quantity: { type: Number, required: true, min: 0.01 },
  unit: { type: String, trim: true, maxlength: 30, default: 'forfait' },
  unitPrice: { type: Number, min: 0, default: 0 },
  pricingMode: { type: String, enum: ['standard', 'supply-installation', 'wall-preparation'], default: 'standard' },
  pricingMethod: { type: String, enum: ['simple', 'detailed', 'per-sqm', 'fixed'], default: 'simple' },
  pricingType: { type: String, enum: ['unit', 'fixed'], default: 'unit' },
  supplyMode: { type: String, enum: ['supply-and-installation', 'installation-only', 'supply-only'], default: 'supply-and-installation' },
  fixedTotal: { type: Number, min: 0, default: 0 },
  materials: { type: [invoiceMaterialSchema], default: [] },
  materialsTotal: { type: Number, min: 0, default: 0 },
  labourCost: { type: Number, min: 0, default: 0 },
  lineSubtotal: { type: Number, min: 0, default: null },
  lineTotal: { type: Number, required: true, min: 0 },
})

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, unique: true, sparse: true, trim: true },
    idempotencyKey: { type: String, unique: true, sparse: true, trim: true, maxlength: 128 },
    requestFingerprint: { type: String, trim: true, maxlength: 64, default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    clientSnapshot: {
      firstName: { type: String, required: true, trim: true, maxlength: 120 },
      lastName: { type: String, required: true, trim: true, maxlength: 120 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      email: { type: String, trim: true, maxlength: 254, default: '' },
      address: { type: String, trim: true, maxlength: 500, default: '' },
      wilaya: { type: String, trim: true, maxlength: 120, default: '' },
    },
    issueDate: { type: Date, required: true },
    dueDate: { type: Date, default: null },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    subtotal: { type: Number, min: 0 },
    lineItems: {
      type: [invoiceLineItemSchema],
      validate: {
        validator: (items) => items.length > 0 && items.length <= 100,
        message: 'Une facture doit contenir entre 1 et 100 lignes.',
      },
    },
    amount: { type: Number, required: true, min: 1 },
    depositAmount: { type: Number, min: 0, default: 0 },
    remainingBalance: { type: Number, min: 0, default: null },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    paymentNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteRequest', default: null },
    requestLanguage: { type: String, enum: ['fr', 'ar'], default: 'fr' },
    requestSnapshot: {
      requestedAt: { type: Date, default: null },
      propertyType: { type: String, trim: true, maxlength: 120, default: '' },
      address: { type: String, trim: true, maxlength: 250, default: '' },
      wilaya: { type: String, trim: true, maxlength: 120, default: '' },
      projectDetails: { type: String, trim: true, maxlength: 5000, default: '' },
      language: { type: String, enum: ['fr', 'ar'], default: 'fr' },
    },
  },
  { timestamps: true }
)

invoiceSchema.index({ issueDate: -1 })
invoiceSchema.index({ paymentStatus: 1 })

module.exports = mongoose.model('Invoice', invoiceSchema)
