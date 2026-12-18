const jwt = require('jsonwebtoken');
const Conversation = require('../models/Conversation');

/**
 * Socket.io wiring for live chat + booking status pushes.
 *
 * Client connects with:
 *   io(URL, { auth: { token: '<JWT access token>' } })
 *
 * Server-side rooms used elsewhere in the app (see bookingController.js):
 *   `user:<userId>`      — booking status pushes to a customer
 *   `business:<bizId>`   — new-booking pushes to a business
 *   `conversation:<id>`  — live chat messages
 */
function initChatSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.role = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // Auto-join the user's/business's personal notification room
    socket.join(`user:${socket.userId}`);
    if (socket.role === 'business') socket.join(`business:${socket.userId}`);

    socket.on('conversation:join', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('chat:send', async ({ conversationId, text }, callback) => {
      try {
        if (!text || !text.trim()) return callback?.({ success: false, message: 'Empty message' });
        const conversation = await Conversation.findById(conversationId).populate('business', 'owner');
        if (!conversation) return callback?.({ success: false, message: 'Conversation not found' });

        const isUser = conversation.user.equals(socket.userId);
        const isBusinessOwner = conversation.business.owner?.equals(socket.userId);
        if (!isUser && !isBusinessOwner) return callback?.({ success: false, message: 'Not authorized' });

        const message = { sender: socket.userId, senderRole: isUser ? 'user' : 'business', text: text.trim() };
        conversation.messages.push(message);
        await conversation.save();

        io.to(`conversation:${conversationId}`).emit('chat:message', { conversationId, ...message });
        callback?.({ success: true });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('disconnect', () => {
      // no-op — presence tracking can be added here later if needed
    });
  });
}

module.exports = initChatSocket;
