const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createBusiness, listBusinesses, getBusiness, getMyBusiness, updateMyBusiness } = require('../controllers/businessController');

router.get('/', listBusinesses);
router.post('/', protect, authorize('business'), createBusiness);
router.get('/me', protect, authorize('business'), getMyBusiness);
router.put('/me', protect, authorize('business'), updateMyBusiness);
router.get('/:id', getBusiness);

module.exports = router;
