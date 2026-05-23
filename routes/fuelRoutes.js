const express = require('express');
const router = express.Router();
const { getFuelLogs, createFuelLog } = require('../controllers/fuelController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/')
  .get(getFuelLogs)
  .post(createFuelLog);

module.exports = router;
