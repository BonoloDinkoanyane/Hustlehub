const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // stored directly for fast ownership checks
  status: { type: String, enum: ['confirmed'], default: 'confirmed' }, // simulated confirmation only 
}, { timestamps: true });

bookingSchema.index({ gig: 1, client: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);