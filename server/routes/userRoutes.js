const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { updateMe } = require('../controllers/userController');

router.put('/me', protect, updateMe);

module.exports = router;
