const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    serviceType: {
      type: String,
      required: [true, 'Please specify service type (e.g. Engine Oil, Brake Inspection, Tire Replacement)'],
    },
    cost: {
      type: Number,
      required: [true, 'Please specify maintenance cost'],
    },
    serviceDate: {
      type: Date,
      required: [true, 'Please enter service date'],
    },
    nextServiceDate: {
      type: Date,
      required: [true, 'Please specify next scheduled service date'],
    },
    remarks: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Maintenance', maintenanceSchema);
