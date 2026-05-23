const express = require('express');
const router = express.Router();
const {
  getShipments,
  getShipmentById,
  createShipment,
  assignResources,
  updateShipmentStatus,
  autoAssignResources,
  queryPredictions,
} = require('../controllers/shipmentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/')
  .get(getShipments)
  .post(authorize('Admin', 'Transport Manager', 'Dispatcher'), createShipment);

router.post('/predict', queryPredictions);

router.route('/:id')
  .get(getShipmentById);

router.put('/:id/assign', authorize('Admin', 'Transport Manager', 'Dispatcher'), assignResources);
router.put('/:id/status', updateShipmentStatus);
router.post('/:id/auto-assign', authorize('Admin', 'Transport Manager', 'Dispatcher'), autoAssignResources);

module.exports = router;
