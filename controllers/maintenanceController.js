const Maintenance = require('../models/Maintenance');
const Vehicle = require('../models/Vehicle');

// @desc    Get all maintenance logs
// @route   GET /api/maintenance
// @access  Private
const getMaintenanceLogs = async (req, res) => {
  try {
    const { vehicleId } = req.query;
    const filter = {};
    if (vehicleId) filter.vehicle = vehicleId;

    const logs = await Maintenance.find(filter).populate('vehicle').sort({ serviceDate: -1 });
    res.json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create maintenance log entry
// @route   POST /api/maintenance
// @access  Private (Admin, Transport Manager)
const createMaintenanceLog = async (req, res) => {
  try {
    const { vehicleId, serviceType, cost, serviceDate, nextServiceDate, remarks, updateVehicleStatus } = req.body;

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    const log = await Maintenance.create({
      vehicle: vehicleId,
      serviceType,
      cost,
      serviceDate,
      nextServiceDate,
      remarks: remarks || '',
    });

    // Option to set vehicle status to "Maintenance" if servicing is active
    if (updateVehicleStatus) {
      vehicle.status = 'Maintenance';
      await vehicle.save();
    }

    res.status(201).json({ success: true, data: log });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMaintenanceLogs,
  createMaintenanceLog,
};
