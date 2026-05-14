const express = require('express');
const router = express.Router();
const Asset = require('../models/Asset');
const Base = require('../models/Base');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorize } = require('../middleware/auth');

// === ASSETS ===
router.get('/assets', authenticate, async (req, res) => {
  try {
    const assets = await Asset.find({ isActive: true });
    res.json(assets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/assets', authenticate, authorize('admin'), async (req, res) => {
  try {
    const asset = await Asset.create(req.body);
    res.status(201).json(asset);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// === BASES ===
router.get('/bases', authenticate, async (req, res) => {
  try {
    const bases = await Base.find({ isActive: true });
    res.json(bases);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/bases', authenticate, authorize('admin'), async (req, res) => {
  try {
    const base = await Base.create(req.body);
    res.status(201).json(base);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// === USERS (admin only) ===
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().populate('assignedBase');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/users', authenticate, authorize('admin'), async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user.toJSON());
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// === AUDIT LOGS ===
router.get('/audit-logs', authenticate, authorize('admin'), async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
