const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const { authenticate, authorize, logAction } = require('../middleware/auth');

// Get assignments
router.get('/', authenticate, async (req, res) => {
  try {
    const { base, asset, status, startDate, endDate, type } = req.query;
    let filter = {};

    if (req.user.role === 'base_commander' && req.user.assignedBase) {
      filter.base = req.user.assignedBase._id;
    } else if (base) {
      filter.base = base;
    }
    if (asset) filter.asset = asset;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.assignmentDate = {};
      if (startDate) filter.assignmentDate.$gte = new Date(startDate);
      if (endDate) filter.assignmentDate.$lte = new Date(endDate + 'T23:59:59');
    }

    const assignments = await Assignment.find(filter)
      .populate('asset').populate('base').populate('assignedBy', 'name username role')
      .sort({ assignmentDate: -1 });

    let result = assignments;
    if (type) result = assignments.filter(a => a.asset?.type === type);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create assignment
router.post('/', authenticate, authorize('admin', 'base_commander'), logAction('CREATE_ASSIGNMENT', 'assignments'), async (req, res) => {
  try {
    const { asset, base, assignedTo, personnelId, rank, quantity, assignmentDate, notes } = req.body;
    const assignment = await Assignment.create({
      asset, base, assignedTo, personnelId, rank, quantity,
      assignmentDate: assignmentDate || Date.now(),
      notes, assignedBy: req.user._id
    });
    const populated = await Assignment.findById(assignment._id)
      .populate('asset').populate('base').populate('assignedBy', 'name username');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Mark as expended
router.patch('/:id/expend', authenticate, authorize('admin', 'base_commander'), logAction('EXPEND_ASSET', 'assignments'), async (req, res) => {
  try {
    const { quantity } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    assignment.expended = (assignment.expended || 0) + quantity;
    if (assignment.expended >= assignment.quantity) assignment.status = 'expended';
    await assignment.save();

    const populated = await Assignment.findById(assignment._id).populate('asset').populate('base').populate('assignedBy', 'name username');
    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Return assignment
router.patch('/:id/return', authenticate, authorize('admin', 'base_commander'), async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndUpdate(req.params.id,
      { status: 'returned', returnDate: Date.now() }, { new: true })
      .populate('asset').populate('base').populate('assignedBy', 'name username');
    res.json(assignment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
