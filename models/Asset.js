const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['weapon', 'vehicle', 'ammunition', 'equipment'], required: true },
  description: { type: String, default: '' },
  unit: { type: String, default: 'units' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Asset', assetSchema);
