const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');

// @desc    Get all drivers
// @route   GET /api/drivers
// @access  Private
const getDrivers = async (req, res) => {
  try {
    const { availability } = req.query;
    const filter = {};
    if (availability) filter.availability = availability;

    const drivers = await Driver.find(filter).populate('assignedVehicle');
    res.json({ success: true, count: drivers.length, data: drivers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single driver
// @route   GET /api/drivers/:id
// @access  Private
const getDriverById = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id).populate('assignedVehicle');
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }
    res.json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a driver
// @route   POST /api/drivers
// @access  Private (Admin, Transport Manager)
const createDriver = async (req, res) => {
  try {
    const { name, licenseNumber, experience, salary, phone, emergencyContact, shift, assignedVehicle } = req.body;

    const exists = await Driver.findOne({ licenseNumber: licenseNumber.toUpperCase() });
    if (exists) {
      return res.status(400).json({ success: false, message: 'License number already registered' });
    }

    const driver = await Driver.create({
      name,
      licenseNumber: licenseNumber.toUpperCase(),
      experience,
      salary,
      phone,
      emergencyContact: emergencyContact || '',
      shift: shift || 'Day',
      assignedVehicle: assignedVehicle || null,
      availability: 'Available',
    });

    // If vehicle is assigned, mark vehicle as "Available" or let it be. Usually, we links it.
    if (assignedVehicle) {
      await Vehicle.findByIdAndUpdate(assignedVehicle, { status: 'Available' });
    }

    res.status(201).json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a driver
// @route   PUT /api/drivers/:id
// @access  Private (Admin, Transport Manager)
const updateDriver = async (req, res) => {
  try {
    let driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    const previousVehicle = driver.assignedVehicle;

    driver = await Driver.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // Handle vehicle assignment changes
    if (req.body.assignedVehicle !== undefined && req.body.assignedVehicle !== previousVehicle) {
      // Free up old vehicle if it was assigned
      if (previousVehicle) {
        await Vehicle.findByIdAndUpdate(previousVehicle, { status: 'Available' });
      }
      // Set new vehicle association
      if (req.body.assignedVehicle) {
        await Vehicle.findByIdAndUpdate(req.body.assignedVehicle, { status: 'Available' });
      }
    }

    res.json({ success: true, data: driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a driver
// @route   DELETE /api/drivers/:id
// @access  Private (Admin, Transport Manager)
const deleteDriver = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    await driver.deleteOne();
    res.json({ success: true, message: 'Driver deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deleteDriver,
};
