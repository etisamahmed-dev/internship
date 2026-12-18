const asyncHandler = require('express-async-handler');
const Conversation = require('../models/Conversation');
const Business = require('../models/Business');

// @desc    List conversations for the logged-in user
// @route   GET /api/chat/me
// @access  Private (user)
const listMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ user: req.user._id })
    .populate('business', 'name')
    .sort({ updatedAt: -1 });
  res.json({ success: true, conversations });
});

// @desc    List conversations for the logged-in business
// @route   GET /api/chat/business-me
// @access  Private (business)
const listBusinessConversations = asyncHandler(async (req, res) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) { res.status(404); throw new Error('No business profile found'); }
  const conversations = await Conversation.find({ business: business._id })
    .populate('user', 'name')
    .sort({ updatedAt: -1 });
  res.json({ success: true, conversations });
});

// @desc    Get or create a conversation between the logged-in user and a business
// @route   POST /api/chat/start
// @access  Private (user)
const startConversation = asyncHandler(async (req, res) => {
  const { businessId, bookingId } = req.body;
  let conversation = await Conversation.findOne({ user: req.user._id, business: businessId });
  if (!conversation) {
    conversation = await Conversation.create({ user: req.user._id, business: businessId, booking: bookingId });
  }
  res.status(201).json({ success: true, conversation });
});

// @desc    Get full message history for a conversation
// @route   GET /api/chat/:id
// @access  Private (must be a participant)
const getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id).populate('business', 'name owner').populate('user', 'name');
  if (!conversation) { res.status(404); throw new Error('Conversation not found'); }

  const isUser = conversation.user._id.equals(req.user._id);
  const isBusinessOwner = conversation.business.owner?.equals(req.user._id);
  if (!isUser && !isBusinessOwner) { res.status(403); throw new Error('Not authorized'); }

  res.json({ success: true, conversation });
});

// @desc    Send a message (REST fallback; live clients use the socket event instead)
// @route   POST /api/chat/:id/messages
// @access  Private (must be a participant)
const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) { res.status(400); throw new Error('Message text is required'); }

  const conversation = await Conversation.findById(req.params.id).populate('business', 'owner');
  if (!conversation) { res.status(404); throw new Error('Conversation not found'); }

  const isUser = conversation.user.equals(req.user._id);
  const isBusinessOwner = conversation.business.owner?.equals(req.user._id);
  if (!isUser && !isBusinessOwner) { res.status(403); throw new Error('Not authorized'); }

  const message = { sender: req.user._id, senderRole: isUser ? 'user' : 'business', text: text.trim() };
  conversation.messages.push(message);
  await conversation.save();

  const io = req.app.get('io');
  io?.to(`conversation:${conversation._id}`).emit('chat:message', message);

  res.status(201).json({ success: true, message });
});

module.exports = { listMyConversations, listBusinessConversations, startConversation, getConversation, sendMessage };
