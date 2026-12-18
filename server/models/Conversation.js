const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: { type: String, enum: ['user', 'business'], required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: { type: Date, default: null }
  },
  { timestamps: true }
);

const conversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    messages: [messageSchema]
  },
  { timestamps: true }
);

conversationSchema.index({ user: 1, business: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
