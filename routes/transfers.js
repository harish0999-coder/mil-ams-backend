const express = require('express');
const router = express.Router();
const Transfer = require('../models/Transfer');
const { authenticate, authorize, logAction } = require('../middleware/auth');

// Get transfers
router.get('/', authenticate, async (req, res) => {
  try {
    const { base, asset, startDate, endDate, status, type } = req.query;
    let filter = {};

    if (req.user.role === 'base_commander' && req.user.assignedBase) {
      const baseId = req.user.assignedBase._id;
      filter.$or = [{ fromBase: baseId }, { toBase: baseId }];
    } else if (base) {
      filter.$or = [{ fromBase: base }, { toBase: base }];
    }
    if (asset) filter.asset = asset;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.transferDate = {};
      if (startDate) filter.transferDate.$gte = new Date(startDate);
      if (endDate) filter.transferDate.$lte = new Date(endDate + 'T23:59:59');
    }

    const transfers = await Transfer.find(filter)
      .populate('asset')
      .populate('fromBase')
      .populate('toBase')
      .populate('initiatedBy', 'name username role')
      .sort({ transferDate: -1 });

    let result = transfers;
    if (type) result = transfers.filter(t => t.asset?.type === type);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create transfer
router.post('/', authenticate, authorize('admin', 'logistics_officer'), logAction('CREATE_TRANSFER', 'transfers'), async (req, res) => {
  try {
    const { asset, fromBase, toBase, quantity, transferDate, notes, referenceNumber } = req.body;
    if (fromBase === toBase) return res.status(400).json({ message: 'Source and destination base must be different' });

    const transfer = await Transfer.create({
      asset, fromBase, toBase, quantity,
      transferDate: transferDate || Date.now(),
      notes, referenceNumber,
      initiatedBy: req.user._id
    });
    const populated = await Transfer.findById(transfer._id)
      .populate('asset').populate('fromBase').populate('toBase').populate('initiatedBy', 'name username');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update transfer status
router.patch('/:id/status', authenticate, authorize('admin', 'logistics_officer'), async (req, res) => {
  try {
    const transfer = await Transfer.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true })
      .populate('asset').populate('fromBase').populate('toBase');
    res.json(transfer);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
