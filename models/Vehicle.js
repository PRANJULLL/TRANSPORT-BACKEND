const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleNumber: {
      type: String,
      required: [true, 'Please enter vehicle registration number'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      required: [true, 'Please select vehicle type'],
      enum: ['Truck', 'Van', 'Container', 'Mini Transport'],
    },
    capacity: {
      type: Number,
      required: [true, 'Please specify loading capacity in kg'],
    },
    fuelType: {
      type: String,
      required: [true, 'Please select fuel type'],
      enum: ['Diesel', 'Petrol', 'CNG', 'Electric'],
      default: 'Diesel',
    },
    status: {
      type: String,
      enum: ['Available', 'On Route', 'Maintenance', 'Inactive'],
      default: 'Available',
    },
    insuranceExpiry: {
      type: Date,
      required: [true, 'Please specify insurance expiry date'],
    },
    pollutionExpiry: {
      type: Date,
      required: [true, 'Please specify pollution certificate expiry date'],
    },
    currentLocation: {
      lat: { type: Number, default: 28.6139 }, // Default to New Delhi coordinates or similar center
      lng: { type: Number, default: 77.2090 },
      address: { type: String, default: 'Warehouse Depot A' },
    },
    documents: [
      {
        name: { type: String },
        fileUrl: { type: String },
        expiryDate: { type: Date },
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
