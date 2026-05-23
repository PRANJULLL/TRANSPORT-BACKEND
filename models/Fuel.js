const mongoose = require('mongoose');

const fuelSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    fuelAmount: {
      type: Number,
      required: [true, 'Please specify fuel quantity in liters'],
    },
    cost: {
      type: Number,
      required: [true, 'Please specify refuel expense cost'],
    },
    mileage: {
      type: Number, // Mileage (odometer reading) at fill-up or fuel efficiency score
      required: [true, 'Please specify vehicle odometer reading (km)'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Fuel', fuelSchema);
