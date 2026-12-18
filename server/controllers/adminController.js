const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Business = require('../models/Business');
const Booking = require('../models/Booking');
const Category = require('../models/Category');

// @desc    List all platform users (customers)
// @route   GET /api/admin/users
// @access  Private (admin)
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'user' }).sort({ createdAt: -1 });
  res.json({ success: true, users });
});

// @desc    Suspend / reactivate a user
// @route   PATCH /api/admin/users/:id/status
// @access  Private (admin)
const setUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended'].includes(status)) { res.status(400); throw new Error('Invalid status'); }
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error('User not found'); }
  user.status = status;
  await user.save();
  res.json({ success: true, user: user.toSafeObject() });
});

// @desc    List all businesses (admin moderation view)
// @route   GET /api/admin/businesses
// @access  Private (admin)
const listAllBusinesses = asyncHandler(async (req, res) => {
  const businesses = await Business.find().populate('category', 'name').populate('owner', 'name email');
  res.json({ success: true, businesses });
});

// @desc    List all bookings platform-wide
// @route   GET /api/admin/bookings
// @access  Private (admin)
const listAllBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate('user', 'name')
    .populate('business', 'name')
    .sort({ createdAt: -1 })
    .limit(500);
  res.json({ success: true, bookings });
});

// @desc    Platform-wide summary numbers for the reports dashboard
// @route   GET /api/admin/reports/summary
// @access  Private (admin)
const reportsSummary = asyncHandler(async (req, res) => {
  const [userCount, activeBusinessCount, totalBusinessCount, bookingCount, gmvAgg] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Business.countDocuments({ status: 'active' }),
    Business.countDocuments(),
    Booking.countDocuments(),
    Booking.aggregate([{ $match: { status: 'done' } }, { $group: { _id: null, total: { $sum: '$priceSnapshot' } } }])
  ]);

  res.json({
    success: true,
    summary: {
      userCount,
      activeBusinessCount,
      totalBusinessCount,
      bookingCount,
      gmv: gmvAgg[0]?.total || 0
    }
  });
});

module.exports = { listUsers, setUserStatus, listAllBusinesses, listAllBookings, reportsSummary };
