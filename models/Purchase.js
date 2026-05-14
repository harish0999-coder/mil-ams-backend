const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  base: { type: mongoose.Schema.Types.ObjectId, ref: 'Base', required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, default: 0 },
  supplier: { type: String, default: '' },
  purchaseDate: { type: Date, default: Date.now },
  referenceNumber: { type: String, default: '' },
  notes: { type: String, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Purchase', purchaseSchema);
