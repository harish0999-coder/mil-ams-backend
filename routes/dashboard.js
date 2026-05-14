const express = require('express');
const router = express.Router();
const Purchase = require('../models/Purchase');
const Transfer = require('../models/Transfer');
const Assignment = require('../models/Assignment');
const Asset = require('../models/Asset');
const Base = require('../models/Base');
const { authenticate } = require('../middleware/auth');

router.get('/metrics', authenticate, async (req, res) => {
  try {
    const { base, startDate, endDate, type } = req.query;

    let baseFilter = {};
    if (req.user.role === 'base_commander' && req.user.assignedBase) {
      baseFilter = req.user.assignedBase._id;
    } else if (base) {
      baseFilter = base;
    }

    const dateFilter = (field) => {
      const f = {};
      if (startDate) f[field] = { ...f[field], $gte: new Date(startDate) };
      if (endDate) f[field] = { ...f[field], $lte: new Date(endDate + 'T23:59:59') };
      return f;
    };

    // Build purchase filter
    let pFilter = {};
    if (baseFilter) pFilter.base = baseFilter;
    Object.assign(pFilter, dateFilter('purchaseDate'));

    // Build transfer filter
    let tFilter = {};
    if (baseFilter) tFilter.$or = [{ fromBase: baseFilter }, { toBase: baseFilter }];
    Object.assign(tFilter, dateFilter('transferDate'));

    // Build assignment filter
    let aFilter = {};
    if (baseFilter) aFilter.base = baseFilter;
    Object.assign(aFilter, dateFilter('assignmentDate'));

    const [purchases, transfersIn, transfersOut, assignments, assets, bases] = await Promise.all([
      Purchase.find(pFilter).populate('asset'),
      Transfer.find(baseFilter ? { toBase: baseFilter, ...dateFilter('transferDate') } : dateFilter('transferDate')).populate('asset'),
      Transfer.find(baseFilter ? { fromBase: baseFilter, ...dateFilter('transferDate') } : dateFilter('transferDate')).populate('asset'),
      Assignment.find(aFilter).populate('asset'),
      Asset.find(),
      Base.find()
    ]);

    // Filter by equipment type
    const filterByType = (arr, assetField = 'asset') => {
      if (!type) return arr;
      return arr.filter(item => item[assetField]?.type === type);
    };

    const filteredPurchases = filterByType(purchases);
    const filteredIn = filterByType(transfersIn);
    const filteredOut = filterByType(transfersOut);
    const filteredAssignments = filterByType(assignments);

    const totalPurchases = filteredPurchases.reduce((s, p) => s + p.quantity, 0);
    const totalTransferIn = filteredIn.reduce((s, t) => s + t.quantity, 0);
    const totalTransferOut = filteredOut.reduce((s, t) => s + t.quantity, 0);
    const totalAssigned = filteredAssignments.filter(a => a.status === 'active').reduce((s, a) => s + a.quantity, 0);
    const totalExpended = filteredAssignments.reduce((s, a) => s + (a.expended || 0), 0);
    const netMovement = totalPurchases + totalTransferIn - totalTransferOut;

    // Opening balance: purchases + transferIn - transferOut - assigned before date range
    const openingBalance = 0; // Simplified; in production calculate from all history before startDate
    const closingBalance = openingBalance + netMovement;

    // Asset breakdown by type
    const typeBreakdown = ['weapon', 'vehicle', 'ammunition', 'equipment'].map(t => {
      const p = purchases.filter(x => x.asset?.type === t).reduce((s, x) => s + x.quantity, 0);
      const ti = transfersIn.filter(x => x.asset?.type === t).reduce((s, x) => s + x.quantity, 0);
      const to = transfersOut.filter(x => x.asset?.type === t).reduce((s, x) => s + x.quantity, 0);
      return { type: t, purchases: p, transferIn: ti, transferOut: to, net: p + ti - to };
    });

    // Recent activity
    const recentPurchases = await Purchase.find(pFilter).populate('asset').populate('base').sort({ createdAt: -1 }).limit(5);
    const recentTransfers = await Transfer.find(tFilter).populate('asset').populate('fromBase').populate('toBase').sort({ createdAt: -1 }).limit(5);

    res.json({
      openingBalance,
      closingBalance,
      netMovement,
      totalPurchases,
      totalTransferIn,
      totalTransferOut,
      totalAssigned,
      totalExpended,
      typeBreakdown,
      recentPurchases,
      recentTransfers,
      totalAssets: assets.length,
      totalBases: bases.length,
      netMovementDetails: {
        purchases: filteredPurchases,
        transfersIn: filteredIn,
        transfersOut: filteredOut
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
