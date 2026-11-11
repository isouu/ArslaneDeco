const mongoose = require('mongoose')

const projectItemRoomSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, trim: true, maxlength: 100 },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    type: { type: String, enum: ['chambre', 'salon', 'cuisine', 'salle-de-bain', 'autre'], required: true },
    surfaceSqm: { type: Number, min: 0, max: 10000, default: null },
  },
  { _id: false },
)

const projectItemSchema = new mongoose.Schema(
  {
    categoryId: { type: String, required: true },
    categoryLabel: { type: String, required: true },
    serviceId: { type: String, required: true },
    serviceName: { type: String, required: true },
    technicalName: { type: String, required: true },
    measurementType: { type: String, enum: ['sqm', 'rooms'], required: true },
    surfaceSqm: { type: Number, default: null },
    roomCount: { type: Number, default: null },
    assignedRooms: { type: [projectItemRoomSchema], default: [] },
    rateDAperSqm: { type: Number, default: null },
    subtotalDA: { type: Number, default: null },
    quoteRequired: { type: Boolean, required: true },
  },
  { _id: false },
)

const roomSchema = new mongoose.Schema({
  id: { type: String, trim: true, maxlength: 100, default: '' },
  type: { type: String, enum: ['chambre', 'salon', 'cuisine', 'salle-de-bain', 'autre'], required: true },
  name: { type: String, trim: true, maxlength: 60, default: '' },
  surfaceSqm: { type: Number, min: 0, max: 10000, default: null },
  services: { type: [{ type: String, enum: ['murs', 'plafond', 'sol'] }], default: [] },
}, { _id: false })

const quoteRequestSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 120 },
    lastName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    wilaya: { type: String, trim: true, maxlength: 120, default: '' },
    address: { type: String, trim: true, maxlength: 250, default: '' },
    propertyType: { type: String, trim: true, default: '' },
    services: {
      type: [{ type: String, trim: true, maxlength: 250 }],
      required: true,
      validate: {
        validator: (services) => services.length > 0,
        message: 'Choisissez au moins un service.',
      },
    },
    projectItems: { type: [projectItemSchema], default: [] },
    measurementMode: { type: String, enum: ['known', 'unknown', 'visit'], default: 'known', index: true },
    serviceType: { type: String, enum: ['supply-and-installation', 'installation-only'], default: 'supply-and-installation' },
    rooms: { type: [roomSchema], default: [] },
    roomCounts: { type: mongoose.Schema.Types.Mixed, default: {} },
    otherRoomType: { type: String, trim: true, maxlength: 60, default: '' },
    requestedServices: { type: [{ type: String, enum: ['murs', 'plafond', 'sol'] }], default: [] },
    preferredAvailability: { type: String, trim: true, maxlength: 250, default: '' },
    photos: { type: [{ type: String, maxlength: 1_100_000 }], default: [] },
    estimatedTotalDA: { type: Number, min: 0, default: 0 },
    estimateNeedsQuote: { type: Boolean, default: false },
    projectDetails: { type: String, trim: true, maxlength: 5000, default: '' },
    editTokenHash: { type: String, select: false },
    submissionKey: { type: String, unique: true, sparse: true, maxlength: 128 },
    requestFingerprint: { type: String, index: true, maxlength: 64 },
    duplicateSignature: { type: String, index: true, maxlength: 64 },
    duplicateWindowKey: { type: String, unique: true, sparse: true, maxlength: 64 },
    potentialDuplicate: { type: Boolean, default: false, index: true },
    duplicateAttemptCount: { type: Number, min: 0, default: 0 },
    duplicateDetectedAt: { type: Date, default: null },
    duplicateReviewedAt: { type: Date, default: null },
    language: { type: String, enum: ['fr', 'ar'], default: 'fr', index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    status: {
      type: String,
      enum: ['new', 'contacted', 'completed', 'visit_pending'],
      default: 'new',
    },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
)

module.exports = mongoose.model('QuoteRequest', quoteRequestSchema)