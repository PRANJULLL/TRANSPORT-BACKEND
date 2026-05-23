const express = require('express');
const router = express.Router();
const { getDashboardStats, exportCsvReport } = require('../controllers/analyticsController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/dashboard', getDashboardStats);
router.get('/export/csv', exportCsvReport);

module.exports = router;
