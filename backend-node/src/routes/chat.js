const express = require('express');
const { Conversation } = require('../models/Conversation');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

const MAX_TITLE_LENGTH = 60;

function titleFromFirstMessage(text) {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= MAX_TITLE_LENGTH) return trimmed || 'New chat';
  return trimmed.slice(0, MAX_TITLE_LENGTH).trim() + '…';
}

// GET /api/chat/conversations — sidebar list, pinned first then most recently updated.
// Returns message previews only (not full message bodies) to keep the list payload light.
router.get('/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.userId })
      .select('title pinned updatedAt createdAt messages')
      .sort({ pinned: -1, updatedAt: -1 })
      .lean();

    const list = conversations.map((c) => ({
      _id: c._id,
      title: c.title,
      pinned: c.pinned,
      updatedAt: c.updatedAt,
      createdAt: c.createdAt,
      messageCount: c.messages.length,
    }));

    res.json({ conversations: list });
  } catch (err) {
    console.error('Conversation list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// POST /api/chat/conversations — create an empty conversation, returned for the client to populate.
router.post('/conversations', async (req, res) => {
  try {
    const conversation = await Conversation.create({ userId: req.userId, title: 'New chat', messages: [] });
    res.status(201).json({ conversation });
  } catch (err) {
    console.error('Conversation create error:', err.message);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// GET /api/chat/conversations/:id — full conversation with all messages, for loading into the chat view.
router.get('/conversations/:id', async (req, res) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ conversation });
  } catch (err) {
    console.error('Conversation get error:', err.message);
    res.status(500).json({ error: 'Failed to fetch conversation' });
  }
});

// POST /api/chat/conversations/:id/messages — append a user+assistant message pair after
// streaming has finished on the client. Auto-titles the conversation from the first user
// message if it hasn't been renamed yet (still at the default "New chat").
router.post('/conversations/:id/messages', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages must be a non-empty array' });
    }
    for (const m of messages) {
      if (!m.role || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string') {
        return res.status(400).json({ error: 'Each message needs a valid role and string content' });
      }
    }

    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const isFirstMessage = conversation.messages.length === 0;
    conversation.messages.push(
      ...messages.map((m) => ({
        role: m.role,
        content: m.content,
        attachedDocId: m.attachedDocId || null,
        attachedFilename: m.attachedFilename || null,
      }))
    );

    if (isFirstMessage && conversation.title === 'New chat') {
      const firstUserMsg = messages.find((m) => m.role === 'user');
      if (firstUserMsg) conversation.title = titleFromFirstMessage(firstUserMsg.content);
    }

    await conversation.save();
    res.status(201).json({ conversation });
  } catch (err) {
    console.error('Conversation append error:', err.message);
    res.status(500).json({ error: 'Failed to save messages' });
  }
});

// PATCH /api/chat/conversations/:id — rename and/or pin/unpin.
router.patch('/conversations/:id', async (req, res) => {
  try {
    const { title, pinned } = req.body;
    const update = {};
    if (typeof title === 'string') {
      if (!title.trim()) return res.status(400).json({ error: 'title cannot be empty' });
      update.title = title.trim().slice(0, MAX_TITLE_LENGTH);
    }
    if (typeof pinned === 'boolean') update.pinned = pinned;

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: 'Provide title and/or pinned to update' });
    }

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      update,
      { new: true }
    );
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ conversation });
  } catch (err) {
    console.error('Conversation update error:', err.message);
    res.status(500).json({ error: 'Failed to update conversation' });
  }
});

// DELETE /api/chat/conversations/:id
router.delete('/conversations/:id', async (req, res) => {
  try {
    const conversation = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Conversation delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

module.exports = router;
