const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  base: { type: mongoose.Schema.Types.ObjectId, ref: 'Base', required: true },
  assignedTo: { type: String, required: true },
  personnelId: { type: String, default: '' },
  rank: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  assignmentDate: { type: Date, default: Date.now },
  returnDate: { type: Date, default: null },
  status: { type: String, enum: ['active', 'returned', 'expended'], default: 'active' },
  expended: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);
