const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { listUsers, setUserStatus, listAllBusinesses, listAllBookings, reportsSummary } = require('../controllers/adminController');
const { approveBusiness, suspendBusiness } = require('../controllers/businessController');
const { createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController');

router.use(protect, authorize('admin'));

router.get('/reports/summary', reportsSummary);

router.get('/users', listUsers);
router.patch('/users/:id/status', setUserStatus);

router.get('/businesses', listAllBusinesses);
router.patch('/businesses/:id/approve', approveBusiness);
router.patch('/businesses/:id/suspend', suspendBusiness);

router.get('/bookings', listAllBookings);

router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

module.exports = router;
