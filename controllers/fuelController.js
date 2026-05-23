const Fuel = require('../models/Fuel');
const Vehicle = require('../models/Vehicle');

// @desc    Get all fuel logs
// @route   GET /api/fuel
// @access  Private
const getFuelLogs = async (req, res) => {
  try {
    const { vehicleId } = req.query;
    const filter = {};
    if (vehicleId) filter.vehicle = vehicleId;

    const logs = await Fuel.find(filter).populate('vehicle').sort({ date: -1 });
    res.json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create fuel log entry
// @route   POST /api/fuel
// @access  Private (Admin, Transport Manager, Driver)
const createFuelLog = async (req, res) => {
  try {
    const { vehicleId, fuelAmount, cost, mileage, date } = req.body;

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    const log = await Fuel.create({
      vehicle: vehicleId,
      fuelAmount,
      cost,
      mileage,
      date: date || new Date(),
    });

    res.status(201).json({ success: true, data: log });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getFuelLogs,
  createFuelLog,
};
