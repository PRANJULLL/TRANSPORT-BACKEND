const express = require('express');
const router = express.Router();
const {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require('../controllers/vehicleController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect); // Ensure all vehicle routes are authenticated

router.route('/')
  .get(getVehicles)
  .post(authorize('Admin', 'Transport Manager'), createVehicle);

router.route('/:id')
  .get(getVehicleById)
  .put(authorize('Admin', 'Transport Manager'), updateVehicle)
  .delete(authorize('Admin', 'Transport Manager'), deleteVehicle);

module.exports = router;
