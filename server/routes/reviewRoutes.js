const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { createReview, listBusinessReviews, listMyReviews, replyToReview } = require('../controllers/reviewController');

router.post('/', protect, authorize('user'), createReview);
router.get('/me', protect, authorize('user'), listMyReviews);
router.get('/business/:businessId', listBusinessReviews);
router.patch('/:id/reply', protect, authorize('business'), replyToReview);

module.exports = router;
