const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Shipment = require('../models/Shipment');
const Fuel = require('../models/Fuel');
const Maintenance = require('../models/Maintenance');

dotenv.config();

const usersData = [
  {
    name: 'Admin Boss',
    email: 'admin@company.com',
    password: 'password123',
    role: 'Admin',
    phone: '9876543201',
    avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Admin',
  },
  {
    name: 'Logistics Manager',
    email: 'manager@company.com',
    password: 'password123',
    role: 'Transport Manager',
    phone: '9876543202',
    avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Manager',
  },
  {
    name: 'Shipment Dispatcher',
    email: 'dispatcher@company.com',
    password: 'password123',
    role: 'Dispatcher',
    phone: '9876543203',
    avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Dispatcher',
  },
  {
    name: 'Main Driver Account',
    email: 'driver@company.com',
    password: 'password123',
    role: 'Driver',
    phone: '9876543204',
    avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Driver',
  },
];

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/transport_management');
    console.log('Connected to MongoDB for seeding...');

    // Clear existing database
    await User.deleteMany();
    await Vehicle.deleteMany();
    await Driver.deleteMany();
    await Shipment.deleteMany();
    await Fuel.deleteMany();
    await Maintenance.deleteMany();

    console.log('Cleaned database tables.');

    // Seed Users
    const users = [];
    for (let u of usersData) {
      const user = new User(u);
      await user.save();
      users.push(user);
    }
    console.log(`Seeded ${users.length} user roles.`);

    const driverUser = users.find((u) => u.role === 'Driver');

    // Seed Vehicles
    const vehicles = await Vehicle.create([
      {
        vehicleNumber: 'MH-12-QW-1122',
        type: 'Container',
        capacity: 12000,
        fuelType: 'Diesel',
        status: 'Available',
        insuranceExpiry: new Date('2027-04-12'),
        pollutionExpiry: new Date('2026-10-18'),
        currentLocation: { lat: 28.5355, lng: 77.2631, address: 'Okhla Terminal Depot' },
      },
      {
        vehicleNumber: 'MH-12-ER-3456',
        type: 'Van',
        capacity: 3000,
        fuelType: 'CNG',
        status: 'Available',
        insuranceExpiry: new Date('2026-12-05'),
        pollutionExpiry: new Date('2026-08-05'),
        currentLocation: { lat: 28.6273, lng: 77.3725, address: 'Noida Warehouse Sector 62' },
      },
      {
        vehicleNumber: 'DL-01-AS-9876',
        type: 'Truck',
        capacity: 8000,
        fuelType: 'Diesel',
        status: 'Available',
        insuranceExpiry: new Date('2027-01-15'),
        pollutionExpiry: new Date('2026-11-20'),
        currentLocation: { lat: 28.4595, lng: 77.0266, address: 'Gurgaon Yard A' },
      },
      {
        vehicleNumber: 'DL-03-DF-4567',
        type: 'Mini Transport',
        capacity: 1000,
        fuelType: 'Electric',
        status: 'Available',
        insuranceExpiry: new Date('2027-02-28'),
        pollutionExpiry: new Date('2026-09-12'),
        currentLocation: { lat: 28.6139, lng: 77.2090, address: 'Connaught Place Central Hub' },
      },
    ]);
    console.log(`Seeded ${vehicles.length} vehicles.`);

    // Seed Drivers
    const drivers = await Driver.create([
      {
        name: 'Main Driver Account',
        licenseNumber: 'DL-876543210',
        assignedVehicle: vehicles[0]._id, // Assigned to Container
        availability: 'Available',
        experience: 8,
        salary: 25000,
        userId: driverUser ? driverUser._id : null,
        phone: '9876543204',
        emergencyContact: '9876543299',
        shift: 'Day',
      },
      {
        name: 'Jane Smith',
        licenseNumber: 'MH-123456789',
        assignedVehicle: vehicles[1]._id, // Assigned to Van
        availability: 'Available',
        experience: 5,
        salary: 19000,
        phone: '9988776655',
        emergencyContact: '9988776644',
        shift: 'Day',
      },
      {
        name: 'Robert Johnson',
        licenseNumber: 'UP-876512345',
        assignedVehicle: vehicles[2]._id, // Assigned to Truck
        availability: 'Available',
        experience: 12,
        salary: 32000,
        phone: '9777666555',
        emergencyContact: '9777666500',
        shift: 'Flexible',
      },
    ]);
    console.log(`Seeded ${drivers.length} drivers.`);

    // Seed Fuel logs
    await Fuel.create([
      {
        vehicle: vehicles[0]._id,
        fuelAmount: 120,
        cost: 10800,
        mileage: 45000,
        date: new Date('2026-05-10'),
      },
      {
        vehicle: vehicles[1]._id,
        fuelAmount: 40,
        cost: 3000,
        mileage: 22000,
        date: new Date('2026-05-12'),
      },
      {
        vehicle: vehicles[2]._id,
        fuelAmount: 95,
        cost: 8550,
        mileage: 67100,
        date: new Date('2026-05-15'),
      },
      {
        vehicle: vehicles[3]._id, // Electric - recorded energy consumption equivalents
        fuelAmount: 30, // kWh
        cost: 300,
        mileage: 8200,
        date: new Date('2026-05-18'),
      },
    ]);
    console.log('Seeded fuel refuelling logs.');

    // Seed Maintenance records
    await Maintenance.create([
      {
        vehicle: vehicles[0]._id,
        serviceType: 'Engine Oil & Filter Replacement',
        cost: 6500,
        serviceDate: new Date('2026-04-10'),
        nextServiceDate: new Date('2026-10-10'),
        remarks: 'Engine runs smoothly, fluids replaced',
      },
      {
        vehicle: vehicles[2]._id,
        serviceType: 'Brake Pad Replacement & Alignment',
        cost: 4200,
        serviceDate: new Date('2026-05-02'),
        nextServiceDate: new Date('2026-05-24'), // Trigger alert in dashboard!
        remarks: 'Brakes calibrated, tire wear normal',
      },
    ]);
    console.log('Seeded maintenance history records.');

    // Seed Shipments
    // 1. Delivered shipment
    await Shipment.create({
      shipmentId: 'SH-840294',
      pickupLocation: { name: 'Warehouse Sector 62, Noida', lat: 28.6273, lng: 77.3725 },
      destination: { name: 'Manufacturing Plant, Gurgaon', lat: 28.4595, lng: 77.0266 },
      vehicle: vehicles[1]._id,
      driver: drivers[1]._id,
      status: 'Delivered',
      priority: 'High',
      estimatedTime: new Date('2026-05-22T14:30:00Z'),
      actualDeliveryTime: new Date('2026-05-22T14:15:00Z'),
      weight: 2200,
      routePath: [
        { lat: 28.6273, lng: 77.3725 },
        { lat: 28.5355, lng: 77.2631 },
        { lat: 28.4595, lng: 77.0266 },
      ],
      trackingHistory: [
        { lat: 28.6273, lng: 77.3725, status: 'Pending', remarks: 'Shipment created' },
        { lat: 28.6273, lng: 77.3725, status: 'Assigned', remarks: 'Assigned driver Jane Smith' },
        { lat: 28.5355, lng: 77.2631, status: 'In Transit', remarks: 'En route passing checkpoints' },
        { lat: 28.4595, lng: 77.0266, status: 'Delivered', remarks: 'Delivered at destination' },
      ],
    });

    // 2. Pending workload
    await Shipment.create({
      shipmentId: 'SH-102947',
      pickupLocation: { name: 'Okhla Terminal Depot', lat: 28.5355, lng: 77.2631 },
      destination: { name: 'Connaught Place Central Hub', lat: 28.6139, lng: 77.2090 },
      status: 'Pending',
      priority: 'Medium',
      estimatedTime: new Date(Date.now() + 3 * 3600 * 1000), // 3 hours from now
      weight: 950,
      routePath: [
        { lat: 28.5355, lng: 77.2631 },
        { lat: 28.5700, lng: 77.2300 },
        { lat: 28.6139, lng: 77.2090 },
      ],
      trackingHistory: [
        { lat: 28.5355, lng: 77.2631, status: 'Pending', remarks: 'Registered in queue' },
      ],
    });

    // 3. In Transit shipment for active GPS tracking demonstration
    await Shipment.create({
      shipmentId: 'SH-592839',
      pickupLocation: { name: 'Noida Warehouse Sector 62', lat: 28.6273, lng: 77.3725 },
      destination: { name: 'Connaught Place Central Hub', lat: 28.6139, lng: 77.2090 },
      vehicle: vehicles[2]._id,
      driver: drivers[2]._id,
      status: 'In Transit',
      priority: 'Critical',
      estimatedTime: new Date(Date.now() + 1 * 3600 * 1000), // 1 hour from now
      weight: 4500,
      routePath: [
        { lat: 28.6273, lng: 77.3725 },
        { lat: 28.6100, lng: 77.3300 },
        { lat: 28.5900, lng: 77.2900 },
        { lat: 28.5700, lng: 77.2500 },
        { lat: 28.6139, lng: 77.2090 },
      ],
      currentCoordinateIndex: 0,
      trackingHistory: [
        { lat: 28.6273, lng: 77.3725, status: 'Pending', remarks: 'Created order' },
        { lat: 28.6273, lng: 77.3725, status: 'Assigned', remarks: 'Vehicle & driver allocated' },
        { lat: 28.6273, lng: 77.3725, status: 'In Transit', remarks: 'Dispatch cleared; departing sector 62' },
      ],
    });

    console.log('Seeded initial shipments.');

    console.log('Seeding completed successfully!');
    mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seeding failure:', error.message);
    mongoose.disconnect();
    process.exit(1);
  }
};

seedData();
