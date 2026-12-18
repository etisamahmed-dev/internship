const asyncHandler = require('express-async-handler');
const Category = require('../models/Category');

// @desc    List all active categories
// @route   GET /api/categories
// @access  Public
const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, categories });
});

// @desc    Create a category
// @route   POST /api/admin/categories
// @access  Private (admin)
const createCategory = asyncHandler(async (req, res) => {
  const { name, icon, description } = req.body;
  if (!name) { res.status(400); throw new Error('Category name is required'); }
  const slug = name.toLowerCase().trim().replace(/\s+/g, '-');
  const exists = await Category.findOne({ slug });
  if (exists) { res.status(409); throw new Error('A category with this name already exists'); }
  const category = await Category.create({ name, slug, icon, description });
  res.status(201).json({ success: true, category });
});

// @desc    Update a category
// @route   PUT /api/admin/categories/:id
// @access  Private (admin)
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) { res.status(404); throw new Error('Category not found'); }
  ['name', 'icon', 'description', 'isActive'].forEach(field => {
    if (req.body[field] !== undefined) category[field] = req.body[field];
  });
  await category.save();
  res.json({ success: true, category });
});

// @desc    Delete (soft-remove) a category
// @route   DELETE /api/admin/categories/:id
// @access  Private (admin)
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) { res.status(404); throw new Error('Category not found'); }
  category.isActive = false;
  await category.save();
  res.json({ success: true, message: 'Category removed' });
});

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
