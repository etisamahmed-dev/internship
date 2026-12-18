const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true }, // e.g. WO-1001
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceNameSnapshot: { type: String, required: true },
    priceSnapshot: { type: Number, required: true },
    scheduledDate: { type: Date, required: true },
    scheduledTime: { type: String, required: true },
    address: { type: String, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'done', 'cancelled'], default: 'pending' },
    cancelledBy: { type: String, enum: ['user', 'business', 'admin', null], default: null },
    reviewed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ business: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
