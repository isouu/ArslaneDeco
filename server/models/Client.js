const mongoose = require('mongoose')

const clientSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 120 },
    lastName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, unique: true, maxlength: 20 },
    address: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Client', clientSchema)
