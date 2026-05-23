const express = require('express');
const router = express.Router();
const { getMaintenanceLogs, createMaintenanceLog } = require('../controllers/maintenanceController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/')
  .get(getMaintenanceLogs)
  .post(authorize('Admin', 'Transport Manager'), createMaintenanceLog);

module.exports = router;
