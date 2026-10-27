const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, trim: true, maxlength: 5000, default: '' },
    // status: 'new' | 'read'
    status: { type: String, enum: ['new', 'read'], default: 'new' },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Message', messageSchema)
