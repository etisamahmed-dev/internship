const asyncHandler = require('express-async-handler');
const Service = require('../models/Service');
const Business = require('../models/Business');

// @desc    Search services (what users browse on the "Search & Book" screen)
// @route   GET /api/services?category=&sort=
// @access  Public
const searchServices = asyncHandler(async (req, res) => {
  const { category, sort } = req.query;
  const filter = { isActive: true };
  if (category) filter.category = category;

  let query = Service.find(filter)
    .populate({ path: 'business', select: 'name city rating reviewCount status', match: { status: 'active' } })
    .populate('category', 'name slug icon');

  const services = await query.exec();
  let results = services.filter(s => s.business); // drop services whose business isn't active

  if (sort === 'price') results.sort((a, b) => a.price - b.price);
  if (sort === 'rating') results.sort((a, b) => (b.business?.rating || 0) - (a.business?.rating || 0));

  res.json({ success: true, count: results.length, services: results });
});

// @desc    List services for own business
// @route   GET /api/services/me
// @access  Private (business)
const listMyServices = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }
  const services = await Service.find({ business: business._id }).sort({ createdAt: -1 });
  res.json({ success: true, services });
});

// @desc    Add a service
// @route   POST /api/services
// @access  Private (business)
const createService = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }

  const { name, description, price, durationMinutes } = req.body;
  if (!name || price === undefined) {
    res.status(400);
    throw new Error('name and price are required');
  }

  const service = await Service.create({
    business: business._id, category: business.category, name, description,
    price, durationMinutes: durationMinutes || 60
  });
  res.status(201).json({ success: true, service });
});

// @desc    Update a service
// @route   PUT /api/services/:id
// @access  Private (business — must own it)
const updateService = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }
  const service = await Service.findOne({ _id: req.params.id, business: business._id });
  if (!service) { res.status(404); throw new Error('Service not found'); }

  ['name', 'description', 'price', 'durationMinutes', 'isActive'].forEach(field => {
    if (req.body[field] !== undefined) service[field] = req.body[field];
  });
  await service.save();
  res.json({ success: true, service });
});

// @desc    Remove a service
// @route   DELETE /api/services/:id
// @access  Private (business — must own it)
const deleteService = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }
  const service = await Service.findOneAndDelete({ _id: req.params.id, business: business._id });
  if (!service) { res.status(404); throw new Error('Service not found'); }
  res.json({ success: true, message: 'Service removed' });
});

module.exports = { searchServices, listMyServices, createService, updateService, deleteService };
