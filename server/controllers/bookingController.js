const asyncHandler = require('express-async-handler');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Business = require('../models/Business');

async function nextTicketNumber() {
  const last = await Booking.findOne().sort({ createdAt: -1 }).select('ticketNumber');
  let n = 1000;
  if (last && last.ticketNumber) {
    const match = last.ticketNumber.match(/(\d+)$/);
    if (match) n = parseInt(match[1], 10) + 1;
  }
  return `WO-${n}`;
}

// @desc    Create a booking (a "work order")
// @route   POST /api/bookings
// @access  Private (user)
const createBooking = asyncHandler(async (req, res) => {
  const { serviceId, scheduledDate, scheduledTime, address } = req.body;

  if (!serviceId || !scheduledDate || !scheduledTime || !address) {
    res.status(400);
    throw new Error('serviceId, scheduledDate, scheduledTime, and address are required');
  }

  const service = await Service.findById(serviceId).populate('business');
  if (!service || !service.isActive) {
    res.status(404);
    throw new Error('Service not found or no longer available');
  }
  if (service.business.status !== 'active') {
    res.status(400);
    throw new Error('This business is not currently accepting bookings');
  }

  const ticketNumber = await nextTicketNumber();

  const booking = await Booking.create({
    ticketNumber,
    user: req.user._id,
    business: service.business._id,
    service: service._id,
    serviceNameSnapshot: service.name,
    priceSnapshot: service.price,
    scheduledDate,
    scheduledTime,
    address,
    status: 'pending'
  });

  const io = req.app.get('io');
  io?.to(`business:${service.business._id}`).emit('booking:new', { bookingId: booking._id, ticketNumber });

  res.status(201).json({ success: true, booking });
});

// @desc    List the logged-in user's bookings
// @route   GET /api/bookings/me
// @access  Private (user)
const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('business', 'name city')
    .sort({ createdAt: -1 });
  res.json({ success: true, bookings });
});

// @desc    List bookings for the logged-in business
// @route   GET /api/bookings/business-me
// @access  Private (business)
const listBusinessBookings = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }
  const bookings = await Booking.find({ business: business._id })
    .populate('user', 'name phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, bookings });
});

// @desc    Get single booking (must belong to requester, or requester is admin)
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('user', 'name phone email')
    .populate('business', 'name city owner')
    .populate('service', 'name price');
  if (!booking) { res.status(404); throw new Error('Booking not found'); }

  const isOwnerUser = booking.user._id.equals(req.user._id);
  const isOwnerBusiness = booking.business.owner?.equals(req.user._id);
  const isStaff = req.user.role === 'admin';
  if (!isOwnerUser && !isOwnerBusiness && !isStaff) {
    res.status(403);
    throw new Error('Not authorized to view this booking');
  }
  res.json({ success: true, booking });
});

// Valid status transitions per role, enforced server-side (this is what the
// prototype's frontend faked with plain JS — here it actually matters).
const TRANSITIONS = {
  business: { pending: ['confirmed', 'cancelled'], confirmed: ['done', 'cancelled'] },
  user: { pending: ['cancelled'], confirmed: ['cancelled'] },
  admin: { pending: ['cancelled'], confirmed: ['cancelled'] }
};

// @desc    Update a booking's status (accept, complete, cancel)
// @route   PATCH /api/bookings/:id/status
// @access  Private
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const booking = await Booking.findById(req.params.id).populate('business');
  if (!booking) { res.status(404); throw new Error('Booking not found'); }

  const isOwnerUser = booking.user.equals(req.user._id);
  const isOwnerBusiness = booking.business.owner?.equals(req.user._id);
  const isStaff = req.user.role === 'admin';

  let actingAs = null;
  if (isOwnerBusiness) actingAs = 'business';
  else if (isOwnerUser) actingAs = 'user';
  else if (isStaff) actingAs = 'admin';

  if (!actingAs) { res.status(403); throw new Error('Not authorized to update this booking'); }

  const allowed = TRANSITIONS[actingAs]?.[booking.status] || [];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(`Cannot move booking from '${booking.status}' to '${status}' as ${actingAs}`);
  }

  booking.status = status;
  if (status === 'cancelled') {
    booking.cancelledBy = actingAs === 'business' ? 'business' : actingAs === 'user' ? 'user' : 'admin';
  }
  await booking.save();

  const io = req.app.get('io');
  io?.to(`user:${booking.user}`).emit('booking:status', { bookingId: booking._id, status });

  res.json({ success: true, booking });
});

module.exports = { createBooking, listMyBookings, listBusinessBookings, getBooking, updateBookingStatus };
