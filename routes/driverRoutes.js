const express = require('express');
const router = express.Router();
const {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deleteDriver,
} = require('../controllers/driverController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/')
  .get(getDrivers)
  .post(authorize('Admin', 'Transport Manager'), createDriver);

router.route('/:id')
  .get(getDriverById)
  .put(authorize('Admin', 'Transport Manager'), updateDriver)
  .delete(authorize('Admin', 'Transport Manager'), deleteDriver);

module.exports = router;
