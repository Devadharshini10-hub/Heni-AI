const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    // Set only when a file was attached to this user message and used for RAG context.
    attachedDocId: { type: String, default: null },
    attachedFilename: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, default: 'New chat' },
    pinned: { type: Boolean, default: false },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

// Pinned chats first, then most recently updated — matches the sidebar ordering.
conversationSchema.index({ userId: 1, pinned: -1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = { Conversation };
