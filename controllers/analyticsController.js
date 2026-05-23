const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Shipment = require('../models/Shipment');
const Fuel = require('../models/Fuel');
const Maintenance = require('../models/Maintenance');

// @desc    Get dashboard summary statistics & chart logs
// @route   GET /api/analytics/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const totalVehicles = await Vehicle.countDocuments();
    const activeDeliveries = await Shipment.countDocuments({ status: 'In Transit' });
    const delayedShipments = await Shipment.countDocuments({ status: 'Delayed' });
    const driversOnRoute = await Driver.countDocuments({ availability: 'On Trip' });

    // Aggregate fuel consumption
    const fuelStats = await Fuel.aggregate([
      {
        $group: {
          _id: null,
          totalLiters: { $sum: '$fuelAmount' },
          totalCost: { $sum: '$cost' },
        },
      },
    ]);
    const fuelConsumption = fuelStats[0] ? fuelStats[0].totalLiters : 0;
    const fuelExpense = fuelStats[0] ? fuelStats[0].totalCost : 0;

    // Maintenance Alerts: vehicles currently in maintenance OR nextServiceDate is past or in next 5 days
    const upcomingDate = new Date();
    upcomingDate.setDate(upcomingDate.getDate() + 5);
    const maintenanceAlertsCount = await Maintenance.countDocuments({
      nextServiceDate: { $lte: upcomingDate },
    });

    const maintenanceCostStats = await Maintenance.aggregate([
      { $group: { _id: null, totalCost: { $sum: '$cost' } } },
    ]);
    const maintenanceExpense = maintenanceCostStats[0] ? maintenanceCostStats[0].totalCost : 0;

    // Calculate revenue (mocked based on weights and distances)
    // Formula: Revenue = (weight * 12) + (distance * 8)
    const shipments = await Shipment.find({});
    let totalRevenue = 0;
    shipments.forEach((s) => {
      // Calculate distance between pickup and destination for mock revenue
      const latDiff = Math.abs(s.pickupLocation.lat - s.destination.lat);
      const lngDiff = Math.abs(s.pickupLocation.lng - s.destination.lng);
      const estDistance = Math.round((latDiff + lngDiff) * 100); // Mock distance multiplier
      if (s.status === 'Delivered') {
        totalRevenue += (s.weight * 0.15) + (estDistance * 10);
      }
    });

    const totalExpense = fuelExpense + maintenanceExpense;

    // Compile Vehicle utilization charts data
    const vehicles = await Vehicle.find({});
    const utilizationData = {
      Available: vehicles.filter((v) => v.status === 'Available').length,
      OnRoute: vehicles.filter((v) => v.status === 'On Route').length,
      Maintenance: vehicles.filter((v) => v.status === 'Maintenance').length,
      Inactive: vehicles.filter((v) => v.status === 'Inactive').length,
    };

    // Monthly Delivery Trends (mocked/grouped by month for Recharts)
    const monthlyTrends = [
      { month: 'Jan', Deliveries: 24, FuelUsage: 450, Revenue: 18000, Costs: 8500 },
      { month: 'Feb', Deliveries: 35, FuelUsage: 600, Revenue: 26000, Costs: 12000 },
      { month: 'Mar', Deliveries: 48, FuelUsage: 800, Revenue: 34000, Costs: 16500 },
      { month: 'Apr', Deliveries: 42, FuelUsage: 710, Revenue: 31000, Costs: 14000 },
      { month: 'May', Deliveries: 56, FuelUsage: 950, Revenue: 42000, Costs: 19800 },
    ];

    // Append current month dynamic stats
    const currentMonthDeliveries = await Shipment.countDocuments({
      status: 'Delivered',
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
    });
    monthlyTrends.push({
      month: new Date().toLocaleString('en-US', { month: 'short' }),
      Deliveries: currentMonthDeliveries > 0 ? currentMonthDeliveries : 15,
      FuelUsage: Math.round(fuelConsumption) || 250,
      Revenue: Math.round(totalRevenue) || 12000,
      Costs: Math.round(totalExpense) || 6000,
    });

    // Delivery Completion Rate
    const totalCount = await Shipment.countDocuments();
    const deliveredCount = await Shipment.countDocuments({ status: 'Delivered' });
    const completionRate = totalCount > 0 ? Math.round((deliveredCount / totalCount) * 100) : 100;

    res.json({
      success: true,
      data: {
        widgets: {
          totalVehicles,
          activeDeliveries,
          delayedShipments,
          driversOnRoute,
          fuelConsumption: Math.round(fuelConsumption),
          maintenanceAlerts: maintenanceAlertsCount,
          revenue: Math.round(totalRevenue),
          expenses: Math.round(totalExpense),
        },
        charts: {
          monthlyTrends,
          utilization: [
            { name: 'Available', value: utilizationData.Available },
            { name: 'On Route', value: utilizationData.OnRoute },
            { name: 'Maintenance', value: utilizationData.Maintenance },
            { name: 'Inactive', value: utilizationData.Inactive },
          ],
          completionRate,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export analytics report to CSV
// @route   GET /api/analytics/export/csv
// @access  Private (Admin, Transport Manager)
const exportCsvReport = async (req, res) => {
  try {
    const { type } = req.query; // 'deliveries', 'fuel', 'drivers'

    let csvContent = '';
    let filename = 'report.csv';

    if (type === 'fuel') {
      filename = 'fuel_efficiency_report.csv';
      const logs = await Fuel.find({}).populate('vehicle');
      csvContent = 'Date,Vehicle Number,Fuel Amount (Liters),Cost,Odometer (km)\n';
      logs.forEach((l) => {
        csvContent += `${new Date(l.date).toLocaleDateString()},${l.vehicle ? l.vehicle.vehicleNumber : 'N/A'},${l.fuelAmount},${l.cost},${l.mileage}\n`;
      });
    } else if (type === 'drivers') {
      filename = 'driver_performance_report.csv';
      const drivers = await Driver.find({});
      csvContent = 'Name,License Number,Phone,Availability,Experience (Years),Salary\n';
      drivers.forEach((d) => {
        csvContent += `"${d.name}","${d.licenseNumber}","${d.phone}","${d.availability}",${d.experience},${d.salary}\n`;
      });
    } else {
      // default: deliveries
      filename = 'logistics_deliveries_report.csv';
      const shipments = await Shipment.find({}).populate('vehicle').populate('driver');
      csvContent = 'Shipment ID,Pickup,Destination,Priority,Status,Weight (kg),Estimated Delivery,Vehicle,Driver\n';
      shipments.forEach((s) => {
        csvContent += `"${s.shipmentId}","${s.pickupLocation.name}","${s.destination.name}","${s.priority}","${s.status}",${s.weight},"${new Date(s.estimatedTime).toLocaleString()}",${s.vehicle ? s.vehicle.vehicleNumber : 'Unassigned'},"${s.driver ? s.driver.name : 'Unassigned'}"\n`;
      });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.status(200).send(csvContent);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  exportCsvReport,
};
