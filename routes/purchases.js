const express = require('express');
const router = express.Router();
const Purchase = require('../models/Purchase');
const { authenticate, authorize, logAction } = require('../middleware/auth');

// Get all purchases (with filters)
router.get('/', authenticate, async (req, res) => {
  try {
    const { base, asset, startDate, endDate, type } = req.query;
    let filter = {};

    if (req.user.role === 'base_commander' && req.user.assignedBase) {
      filter.base = req.user.assignedBase._id;
    } else if (base) {
      filter.base = base;
    }
    if (asset) filter.asset = asset;
    if (startDate || endDate) {
      filter.purchaseDate = {};
      if (startDate) filter.purchaseDate.$gte = new Date(startDate);
      if (endDate) filter.purchaseDate.$lte = new Date(endDate + 'T23:59:59');
    }

    let query = Purchase.find(filter)
      .populate('asset')
      .populate('base')
      .populate('recordedBy', 'name username role')
      .sort({ purchaseDate: -1 });

    const purchases = await query;

    // Filter by equipment type if requested
    let result = purchases;
    if (type) result = purchases.filter(p => p.asset?.type === type);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create purchase
router.post('/', authenticate, authorize('admin', 'logistics_officer'), logAction('CREATE_PURCHASE', 'purchases'), async (req, res) => {
  try {
    const { asset, base, quantity, unitCost, supplier, purchaseDate, referenceNumber, notes } = req.body;
    const purchase = await Purchase.create({
      asset, base, quantity, unitCost, supplier,
      purchaseDate: purchaseDate || Date.now(),
      referenceNumber, notes,
      recordedBy: req.user._id
    });
    const populated = await Purchase.findById(purchase._id).populate('asset').populate('base').populate('recordedBy', 'name username');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete purchase (admin only)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    await Purchase.findByIdAndDelete(req.params.id);
    res.json({ message: 'Purchase deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
