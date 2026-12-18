const asyncHandler = require('express-async-handler');

// @desc    Update own profile
// @route   PUT /api/users/me
// @access  Private
const updateMe = asyncHandler(async (req, res) => {
  ['name', 'phone', 'city', 'address'].forEach(field => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });
  await req.user.save();
  res.json({ success: true, user: req.user.toSafeObject() });
});

module.exports = { updateMe };
