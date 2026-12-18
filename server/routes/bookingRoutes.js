const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createBooking, listMyBookings, listBusinessBookings, getBooking, updateBookingStatus
} = require('../controllers/bookingController');

router.post('/', protect, authorize('user'), createBooking);
router.get('/me', protect, authorize('user'), listMyBookings);
router.get('/business-me', protect, authorize('business'), listBusinessBookings);
router.get('/:id', protect, getBooking);
router.patch('/:id/status', protect, updateBookingStatus);

module.exports = router;
