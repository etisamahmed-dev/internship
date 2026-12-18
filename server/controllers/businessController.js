const asyncHandler = require('express-async-handler');
const Business = require('../models/Business');

// @desc    Register a business profile for the logged-in 'business' user
// @route   POST /api/businesses
// @access  Private (business role)
const createBusiness = asyncHandler(async (req, res) => {
  const existing = await Business.findOne({ owner: req.user._id });
  if (existing) {
    res.status(409);
    throw new Error('You already have a registered business profile');
  }

  const { name, category, description, city } = req.body;
  if (!name || !category || !city) {
    res.status(400);
    throw new Error('name, category, and city are required');
  }

  const business = await Business.create({
    owner: req.user._id, name, category, description, city,
    status: 'pending' // requires admin approval before appearing in search
  });

  res.status(201).json({ success: true, business });
});

// @desc    Public search/browse of active businesses
// @route   GET /api/businesses?category=&city=&sort=
// @access  Public
const listBusinesses = asyncHandler(async (req, res) => {
  const { category, city, sort } = req.query;
  const filter = { status: 'active' };
  if (category) filter.category = category;
  if (city) filter.city = new RegExp(city, 'i');

  let query = Business.find(filter).populate('category', 'name slug icon');
  if (sort === 'rating') query = query.sort({ rating: -1 });
  if (sort === 'newest') query = query.sort({ createdAt: -1 });

  const businesses = await query.exec();
  res.json({ success: true, count: businesses.length, businesses });
});

// @desc    Get single business (public profile)
// @route   GET /api/businesses/:id
// @access  Public
const getBusiness = asyncHandler(async (req, res) => {
  const business = await Business.findById(req.params.id).populate('category', 'name slug icon');
  if (!business) {
    res.status(404);
    throw new Error('Business not found');
  }
  res.json({ success: true, business });
});

// @desc    Get the logged-in business owner's own business
// @route   GET /api/businesses/me
// @access  Private (business role)
const getMyBusiness = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id }).populate('category', 'name slug icon');
  if (!business) {
    res.status(404);
    throw new Error('No business profile found for this account');
  }
  res.json({ success: true, business });
});

// @desc    Update own business profile
// @route   PUT /api/businesses/me
// @access  Private (business role)
const updateMyBusiness = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) {
    res.status(404);
    throw new Error('No business profile found for this account');
  }
  const editable = ['name', 'category', 'description', 'city'];
  editable.forEach(field => {
    if (req.body[field] !== undefined) business[field] = req.body[field];
  });
  await business.save();
  res.json({ success: true, business });
});

// @desc    Admin: approve a pending business
// @route   PATCH /api/admin/businesses/:id/approve
// @access  Private (admin)
const approveBusiness = asyncHandler(async (req, res) => {
  const business = await Business.findById(req.params.id);
  if (!business) {
    res.status(404);
    throw new Error('Business not found');
  }
  business.status = 'active';
  await business.save();
  res.json({ success: true, business });
});

// @desc    Admin: suspend a business
// @route   PATCH /api/admin/businesses/:id/suspend
// @access  Private (admin)
const suspendBusiness = asyncHandler(async (req, res) => {
  const business = await Business.findById(req.params.id);
  if (!business) {
    res.status(404);
    throw new Error('Business not found');
  }
  business.status = 'suspended';
  await business.save();
  res.json({ success: true, business });
});

module.exports = {
  createBusiness, listBusinesses, getBusiness, getMyBusiness, updateMyBusiness,
  approveBusiness, suspendBusiness
};
