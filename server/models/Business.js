const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    description: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

businessSchema.index({ category: 1, city: 1, status: 1 });

module.exports = mongoose.model('Business', businessSchema);
