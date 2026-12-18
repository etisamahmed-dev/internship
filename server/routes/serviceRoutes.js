const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { searchServices, listMyServices, createService, updateService, deleteService } = require('../controllers/serviceController');

router.get('/', searchServices);
router.get('/me', protect, authorize('business'), listMyServices);
router.post('/', protect, authorize('business'), createService);
router.put('/:id', protect, authorize('business'), updateService);
router.delete('/:id', protect, authorize('business'), deleteService);

module.exports = router;
