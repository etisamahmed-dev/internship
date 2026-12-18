const asyncHandler = require('express-async-handler');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Business = require('../models/Business');

async function recalcBusinessRating(businessId) {
  const stats = await Review.aggregate([
    { $match: { business: businessId } },
    { $group: { _id: '$business', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  const business = await Business.findById(businessId);
  if (!business) return;
  business.rating = stats.length ? Math.round(stats[0].avg * 10) / 10 : 0;
  business.reviewCount = stats.length ? stats[0].count : 0;
  await business.save();
}

// @desc    Leave a review for a completed booking
// @route   POST /api/reviews
// @access  Private (user)
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, text } = req.body;
  if (!bookingId || !rating) {
    res.status(400);
    throw new Error('bookingId and rating are required');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) { res.status(404); throw new Error('Booking not found'); }
  if (!booking.user.equals(req.user._id)) { res.status(403); throw new Error('Not your booking'); }
  if (booking.status !== 'done') { res.status(400); throw new Error('Can only review completed bookings'); }
  if (booking.reviewed) { res.status(409); throw new Error('This booking has already been reviewed'); }

  const review = await Review.create({
    booking: booking._id, user: req.user._id, business: booking.business, rating, text
  });

  booking.reviewed = true;
  await booking.save();
  await recalcBusinessRating(booking.business);

  res.status(201).json({ success: true, review });
});

// @desc    Get reviews for a business (public)
// @route   GET /api/reviews/business/:businessId
// @access  Public
const listBusinessReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ business: req.params.businessId })
    .populate('user', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, reviews });
});

// @desc    Get the logged-in user's own reviews
// @route   GET /api/reviews/me
// @access  Private (user)
const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('business', 'name')
    .sort({ createdAt: -1 });
  res.json({ success: true, reviews });
});

// @desc    Business replies to a review
// @route   PATCH /api/reviews/:id/reply
// @access  Private (business — must own the reviewed business)
const replyToReview = asyncHandler(async (req, res) => {
  const { reply } = req.body;
  const review = await Review.findById(req.params.id).populate('business');
  if (!review) { res.status(404); throw new Error('Review not found'); }
  if (!review.business.owner.equals(req.user._id)) { res.status(403); throw new Error('Not authorized'); }
  review.businessReply = reply;
  await review.save();
  res.json({ success: true, review });
});

module.exports = { createReview, listBusinessReviews, listMyReviews, replyToReview };
