const mongoose = require('mongoose')
const invoiceLineItemSchema = new mongoose.Schema({
  serviceId: { type: String, trim: true, maxlength: 120, default: null },
  isCustom: { type: Boolean, default: false },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  quantity: { type: Number, required: true, min: 0.01 },
  unit: { type: String, trim: true, maxlength: 30, default: 'forfait' },
  unitPrice: { type: Number, required: true, min: 0 },
  lineSubtotal: { type: Number, min: 0, default: null },
  discountPercentage: { type: Number, min: 0, max: 100, default: 0 },
  discountAmount: { type: Number, min: 0, default: 0 },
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
    discountTotal: { type: Number, min: 0, default: 0 },
    amount: { type: Number, required: true, min: 1 },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    paymentNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteRequest', default: null },
    requestSnapshot: {
      requestedAt: { type: Date, default: null },
      propertyType: { type: String, trim: true, maxlength: 120, default: '' },
      address: { type: String, trim: true, maxlength: 250, default: '' },
      wilaya: { type: String, trim: true, maxlength: 120, default: '' },
      projectDetails: { type: String, trim: true, maxlength: 5000, default: '' },
    },
  },
  { timestamps: true }
)

invoiceSchema.index({ issueDate: -1 })
invoiceSchema.index({ paymentStatus: 1 })

module.exports = mongoose.model('Invoice', invoiceSchema)
