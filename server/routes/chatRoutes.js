const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  listMyConversations, listBusinessConversations, startConversation, getConversation, sendMessage
} = require('../controllers/chatController');

router.get('/me', protect, authorize('user'), listMyConversations);
router.get('/business-me', protect, authorize('business'), listBusinessConversations);
router.post('/start', protect, authorize('user'), startConversation);
router.get('/:id', protect, getConversation);
router.post('/:id/messages', protect, sendMessage);

module.exports = router;
