const Shipment = require('../models/Shipment');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const { predictDelay, getSmartVehicleAllocation, predictFuelConsumption } = require('../services/aiPredictor');

// Helper to generate coordinates path (linear interpolation for simulation)
const generateRoutePath = (start, end, steps = 20) => {
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const ratio = i / steps;
    const lat = start.lat + (end.lat - start.lat) * ratio;
    const lng = start.lng + (end.lng - start.lng) * ratio;
    path.push({ lat, lng });
  }
  return path;
};

// Helper to compute distance (Haversine formula in km)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return parseFloat(d.toFixed(2));
};

// @desc    Get all shipments
// @route   GET /api/shipments
// @access  Private
const getShipments = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'Driver') {
      // Find driver profile first
      const driver = await Driver.findOne({ userId: req.user._id });
      if (driver) {
        filter.driver = driver._id;
      }
    }

    const shipments = await Shipment.find(filter)
      .populate('vehicle')
      .populate('driver')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: shipments.length, data: shipments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single shipment
// @route   GET /api/shipments/:id
// @access  Private
const getShipmentById = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate('vehicle')
      .populate('driver');

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    res.json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a shipment
// @route   POST /api/shipments
// @access  Private (Admin, Transport Manager, Dispatcher)
const createShipment = async (req, res) => {
  try {
    const { pickupLocation, destination, priority, weight } = req.body;

    const shipmentId = 'SH-' + Math.floor(100000 + Math.random() * 900000);
    const distance = calculateDistance(pickupLocation.lat, pickupLocation.lng, destination.lat, destination.lng);

    // Build route steps
    const routePath = generateRoutePath(pickupLocation, destination, 20);

    // Initial AI Estimation
    const aiDelay = predictDelay({
      distanceKm: distance,
      weightKg: weight,
      priority,
      driverExperience: 5,
    });

    const estimatedTime = new Date();
    estimatedTime.setMinutes(estimatedTime.getMinutes() + aiDelay.predictedDurationMinutes);

    const shipment = await Shipment.create({
      shipmentId,
      pickupLocation,
      destination,
      priority,
      weight,
      estimatedTime,
      routePath,
      status: 'Pending',
      trackingHistory: [
        {
          lat: pickupLocation.lat,
          lng: pickupLocation.lng,
          status: 'Pending',
          remarks: 'Shipment registered and queued for allocation',
        },
      ],
    });

    res.status(201).json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign Vehicle and Driver manually
// @route   PUT /api/shipments/:id/assign
// @access  Private (Admin, Transport Manager, Dispatcher)
const assignResources = async (req, res) => {
  try {
    const { vehicleId, driverId } = req.body;
    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || vehicle.status !== 'Available') {
      return res.status(400).json({ success: false, message: 'Vehicle is unavailable or not found' });
    }

    const driver = await Driver.findById(driverId);
    if (!driver || driver.availability !== 'Available') {
      return res.status(400).json({ success: false, message: 'Driver is unavailable or not found' });
    }

    // Set resource states
    vehicle.status = 'Available'; // Remains available until in-transit
    await vehicle.save();
    driver.assignedVehicle = vehicle._id;
    await driver.save();

    // Update shipment details
    shipment.vehicle = vehicle._id;
    shipment.driver = driver._id;
    shipment.status = 'Assigned';
    shipment.trackingHistory.push({
      lat: shipment.pickupLocation.lat,
      lng: shipment.pickupLocation.lng,
      status: 'Assigned',
      remarks: `Assigned vehicle ${vehicle.vehicleNumber} and driver ${driver.name}`,
    });

    // Re-run AI delay prediction incorporating driver experience
    const distance = calculateDistance(shipment.pickupLocation.lat, shipment.pickupLocation.lng, shipment.destination.lat, shipment.destination.lng);
    const aiDelay = predictDelay({
      distanceKm: distance,
      weightKg: shipment.weight,
      priority: shipment.priority,
      driverExperience: driver.experience,
      vehicleStatus: vehicle.status,
    });

    const estimatedTime = new Date();
    estimatedTime.setMinutes(estimatedTime.getMinutes() + aiDelay.predictedDurationMinutes);
    shipment.estimatedTime = estimatedTime;

    await shipment.save();

    res.json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update Shipment Status (Transit Workflow)
// @route   PUT /api/shipments/:id/status
// @access  Private (Admin, Transport Manager, Dispatcher, Driver)
const updateShipmentStatus = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const shipment = await Shipment.findById(req.params.id).populate('vehicle').populate('driver');

    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    shipment.status = status;

    // Track status audit log
    shipment.trackingHistory.push({
      lat: shipment.trackingHistory[shipment.trackingHistory.length - 1].lat,
      lng: shipment.trackingHistory[shipment.trackingHistory.length - 1].lng,
      status,
      remarks: remarks || `Status updated to ${status}`,
    });

    // Trigger resource allocations based on state
    if (status === 'In Transit') {
      shipment.currentCoordinateIndex = 0;
      if (shipment.vehicle) {
        await Vehicle.findByIdAndUpdate(shipment.vehicle._id, { status: 'On Route' });
      }
      if (shipment.driver) {
        await Driver.findByIdAndUpdate(shipment.driver._id, { availability: 'On Trip' });
      }
    } else if (status === 'Delivered') {
      shipment.actualDeliveryTime = new Date();
      if (shipment.vehicle) {
        await Vehicle.findByIdAndUpdate(shipment.vehicle._id, {
          status: 'Available',
          'currentLocation.lat': shipment.destination.lat,
          'currentLocation.lng': shipment.destination.lng,
          'currentLocation.address': shipment.destination.name,
        });
      }
      if (shipment.driver) {
        await Driver.findByIdAndUpdate(shipment.driver._id, { availability: 'Available' });
      }
    } else if (status === 'Cancelled' || status === 'Delayed') {
      if (status === 'Cancelled') {
        if (shipment.vehicle) {
          await Vehicle.findByIdAndUpdate(shipment.vehicle._id, { status: 'Available' });
        }
        if (shipment.driver) {
          await Driver.findByIdAndUpdate(shipment.driver._id, { availability: 'Available' });
        }
      }
    }

    await shipment.save();

    // Trigger Socket.io real-time update global dispatcher (handled in server.js but we broadcast state here too)
    if (global.io) {
      global.io.emit('shipmentUpdate', shipment);
    }

    res.json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Auto assign resources via smart algorithm
// @route   POST /api/shipments/:id/auto-assign
// @access  Private (Admin, Transport Manager, Dispatcher)
const autoAssignResources = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Shipment not found' });
    }

    const vehicles = await Vehicle.find({ status: 'Available' });
    const recommendations = getSmartVehicleAllocation(shipment.weight, vehicles);

    if (recommendations.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No available vehicles found matching weight requirements',
      });
    }

    // Pick top-scoring vehicle
    const selectedVehicle = recommendations[0].vehicle;

    // Find available driver assigned to this vehicle type or any available driver
    const driver = await Driver.findOne({
      availability: 'Available',
      $or: [{ assignedVehicle: selectedVehicle._id }, { assignedVehicle: null }],
    });

    if (!driver) {
      return res.status(400).json({
        success: false,
        message: `Allocated vehicle ${selectedVehicle.vehicleNumber} but no drivers are currently available`,
      });
    }

    // Connect them
    selectedVehicle.status = 'Available';
    await selectedVehicle.save();

    driver.assignedVehicle = selectedVehicle._id;
    await driver.save();

    shipment.vehicle = selectedVehicle._id;
    shipment.driver = driver._id;
    shipment.status = 'Assigned';
    shipment.trackingHistory.push({
      lat: shipment.pickupLocation.lat,
      lng: shipment.pickupLocation.lng,
      status: 'Assigned',
      remarks: `Auto-allocated vehicle ${selectedVehicle.vehicleNumber} (Match Score: ${recommendations[0].score}%) and driver ${driver.name}`,
    });

    await shipment.save();

    res.json({ success: true, vehicleScore: recommendations[0].score, data: shipment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Retrieve predictive analytical suggestions for user simulation planning
// @route   POST /api/shipments/predict
// @access  Private
const queryPredictions = async (req, res) => {
  try {
    const { pickupLocation, destination, weight, priority, vehicleId } = req.body;

    const distance = calculateDistance(pickupLocation.lat, pickupLocation.lng, destination.lat, destination.lng);
    let vehicle = null;
    if (vehicleId) {
      vehicle = await Vehicle.findById(vehicleId);
    }

    const delayDetails = predictDelay({
      distanceKm: distance,
      weightKg: weight,
      priority,
      driverExperience: 5,
    });

    const fuelDetails = predictFuelConsumption(
      distance,
      weight,
      vehicle ? vehicle.type : 'Truck',
      vehicle ? vehicle.fuelType : 'Diesel'
    );

    res.json({
      success: true,
      data: {
        distanceKm: distance,
        delayPrediction: delayDetails,
        fuelPrediction: fuelDetails,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getShipments,
  getShipmentById,
  createShipment,
  assignResources,
  updateShipmentStatus,
  autoAssignResources,
  queryPredictions,
};
