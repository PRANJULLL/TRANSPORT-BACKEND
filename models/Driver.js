const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please enter driver name'],
      trim: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'Please enter license number'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    availability: {
      type: String,
      enum: ['Available', 'On Trip', 'On Leave', 'Suspended'],
      default: 'Available',
    },
    experience: {
      type: Number,
      required: [true, 'Please specify driver experience in years'],
    },
    salary: {
      type: Number,
      required: [true, 'Please specify driver salary'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    phone: {
      type: String,
      required: [true, 'Please enter phone number'],
    },
    emergencyContact: {
      type: String,
      default: '',
    },
    shift: {
      type: String,
      enum: ['Day', 'Night', 'Flexible'],
      default: 'Day',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Driver', driverSchema);
