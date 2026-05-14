require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Base = require('../models/Base');
const Asset = require('../models/Asset');
const Purchase = require('../models/Purchase');
const Transfer = require('../models/Transfer');
const Assignment = require('../models/Assignment');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}), Base.deleteMany({}), Asset.deleteMany({}),
    Purchase.deleteMany({}), Transfer.deleteMany({}), Assignment.deleteMany({})
  ]);

  // Create Bases
  const bases = await Base.insertMany([
    { name: 'Alpha Base', location: 'Northern Sector', code: 'ALPHA', commander: 'Col. James Carter' },
    { name: 'Bravo Base', location: 'Eastern Sector', code: 'BRAVO', commander: 'Col. Sarah Mitchell' },
    { name: 'Charlie Base', location: 'Southern Sector', code: 'CHARLIE', commander: 'Col. Robert Hayes' },
  ]);

  // Create Assets
  const assets = await Asset.insertMany([
    { name: 'M4 Carbine', type: 'weapon', description: 'Standard assault rifle', unit: 'units' },
    { name: 'AH-64 Apache', type: 'vehicle', description: 'Attack helicopter', unit: 'units' },
    { name: '5.56mm Ammunition', type: 'ammunition', description: 'Standard rifle rounds', unit: 'rounds' },
    { name: 'M1 Abrams Tank', type: 'vehicle', description: 'Main battle tank', unit: 'units' },
    { name: 'M240 Machine Gun', type: 'weapon', description: 'General purpose machine gun', unit: 'units' },
    { name: 'Night Vision Goggles', type: 'equipment', description: 'Gen 3 NVGs', unit: 'units' },
    { name: '7.62mm Ammunition', type: 'ammunition', description: 'Machine gun rounds', unit: 'rounds' },
    { name: 'Humvee', type: 'vehicle', description: 'High Mobility Multipurpose Wheeled Vehicle', unit: 'units' },
  ]);

  // Create Users
  const admin = await User.create({
    username: 'admin', password: 'Admin@1234', role: 'admin',
    name: 'System Administrator', email: 'admin@military.gov', assignedBase: null
  });
  const commander1 = await User.create({
    username: 'alpha_cmd', password: 'Commander@1', role: 'base_commander',
    name: 'Col. James Carter', email: 'alpha.cmd@military.gov', assignedBase: bases[0]._id
  });
  const commander2 = await User.create({
    username: 'bravo_cmd', password: 'Commander@2', role: 'base_commander',
    name: 'Col. Sarah Mitchell', email: 'bravo.cmd@military.gov', assignedBase: bases[1]._id
  });
  const logistics = await User.create({
    username: 'logistics1', password: 'Logistics@1', role: 'logistics_officer',
    name: 'Lt. Michael Torres', email: 'logistics1@military.gov', assignedBase: null
  });

  // Create Purchases
  const now = new Date();
  const purchases = await Purchase.insertMany([
    { asset: assets[0]._id, base: bases[0]._id, quantity: 150, unitCost: 1200, supplier: 'DefenseCorp', purchaseDate: new Date(now - 30*86400000), referenceNumber: 'PO-001', recordedBy: admin._id },
    { asset: assets[2]._id, base: bases[0]._id, quantity: 50000, unitCost: 0.5, supplier: 'AmmoCo', purchaseDate: new Date(now - 25*86400000), referenceNumber: 'PO-002', recordedBy: logistics._id },
    { asset: assets[1]._id, base: bases[1]._id, quantity: 5, unitCost: 35000000, supplier: 'Boeing Defense', purchaseDate: new Date(now - 20*86400000), referenceNumber: 'PO-003', recordedBy: admin._id },
    { asset: assets[4]._id, base: bases[2]._id, quantity: 30, unitCost: 8000, supplier: 'WeaponsTech', purchaseDate: new Date(now - 15*86400000), referenceNumber: 'PO-004', recordedBy: logistics._id },
    { asset: assets[7]._id, base: bases[0]._id, quantity: 20, unitCost: 220000, supplier: 'AMGeneral', purchaseDate: new Date(now - 10*86400000), referenceNumber: 'PO-005', recordedBy: admin._id },
    { asset: assets[5]._id, base: bases[1]._id, quantity: 80, unitCost: 3500, supplier: 'TechVision', purchaseDate: new Date(now - 5*86400000), referenceNumber: 'PO-006', recordedBy: logistics._id },
  ]);

  // Create Transfers
  const transfers = await Transfer.insertMany([
    { asset: assets[0]._id, fromBase: bases[0]._id, toBase: bases[2]._id, quantity: 30, transferDate: new Date(now - 18*86400000), status: 'completed', referenceNumber: 'TR-001', initiatedBy: admin._id },
    { asset: assets[2]._id, fromBase: bases[0]._id, toBase: bases[1]._id, quantity: 10000, transferDate: new Date(now - 12*86400000), status: 'completed', referenceNumber: 'TR-002', initiatedBy: logistics._id },
    { asset: assets[7]._id, fromBase: bases[0]._id, toBase: bases[2]._id, quantity: 5, transferDate: new Date(now - 7*86400000), status: 'in_transit', referenceNumber: 'TR-003', initiatedBy: admin._id },
    { asset: assets[5]._id, fromBase: bases[1]._id, toBase: bases[0]._id, quantity: 20, transferDate: new Date(now - 3*86400000), status: 'completed', referenceNumber: 'TR-004', initiatedBy: logistics._id },
  ]);

  // Create Assignments
  await Assignment.insertMany([
    { asset: assets[0]._id, base: bases[0]._id, assignedTo: 'Sgt. John Williams', personnelId: 'P-1001', rank: 'Sergeant', quantity: 5, assignmentDate: new Date(now - 15*86400000), status: 'active', assignedBy: commander1._id },
    { asset: assets[2]._id, base: bases[0]._id, assignedTo: '1st Platoon', personnelId: 'U-2001', rank: 'Platoon', quantity: 5000, assignmentDate: new Date(now - 10*86400000), status: 'active', expended: 1200, assignedBy: commander1._id },
    { asset: assets[4]._id, base: bases[2]._id, assignedTo: 'Cpl. Emily Rodriguez', personnelId: 'P-2045', rank: 'Corporal', quantity: 2, assignmentDate: new Date(now - 8*86400000), status: 'active', assignedBy: commander2._id },
    { asset: assets[5]._id, base: bases[1]._id, assignedTo: '2nd Squad', personnelId: 'U-3002', rank: 'Squad', quantity: 10, assignmentDate: new Date(now - 5*86400000), status: 'active', assignedBy: commander2._id },
  ]);

  console.log('✅ Database seeded successfully!');
  console.log('\n=== LOGIN CREDENTIALS ===');
  console.log('Admin:           admin / Admin@1234');
  console.log('Alpha Commander: alpha_cmd / Commander@1');
  console.log('Bravo Commander: bravo_cmd / Commander@2');
  console.log('Logistics:       logistics1 / Logistics@1');
  
  await mongoose.disconnect();
}

seed().catch(console.error);
