const express = require('express');
const axios = require('axios');
const { KnowledgeQA } = require('../models/Knowledge');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const PY_API_URL = process.env.PY_API_URL || 'http://backend-py:8000';

router.use(requireAuth);

// POST /api/knowledge/ask  { docId, filename, question }
// Proxies the actual RAG call to backend-py (FAISS lives there), then persists
// the resulting Q&A pair to Mongo so history survives a page reload.
router.post('/ask', async (req, res) => {
  try {
    const { docId, filename, question } = req.body;
    if (!docId || !question || !question.trim()) {
      return res.status(400).json({ error: 'docId and question are required' });
    }

    const { data } = await axios.post(
      `${PY_API_URL}/api/knowledge/ask`,
      { doc_id: docId, question },
      { timeout: 30000 }
    );

    const qa = await KnowledgeQA.create({
      userId: req.userId,
      docId,
      filename: filename || 'Unknown document',
      question,
      answer: data.answer,
      sourcesUsed: data.sources_used || 0,
    });

    res.status(201).json({ qa, answer: data.answer, sourcesUsed: data.sources_used || 0 });
  } catch (err) {
    console.error('Knowledge ask error:', err.message);
    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'Groq access denied — likely a regional or account-level restriction on this API key.',
      });
    }
    if (err.response?.status === 404) {
      return res.status(404).json({ error: 'Document not found. It may have been removed after a server restart — try re-uploading it.' });
    }
    if (err.response?.data?.detail) {
      return res.status(err.response.status || 500).json({ error: err.response.data.detail });
    }
    res.status(500).json({ error: 'Failed to get an answer' });
  }
});

// GET /api/knowledge/history?docId=...  — history for one document, or all of the user's
// history if docId is omitted.
router.get('/history', async (req, res) => {
  try {
    const { docId } = req.query;
    const filter = { userId: req.userId };
    if (docId) filter.docId = docId;

    const history = await KnowledgeQA.find(filter).sort({ createdAt: 1 });
    res.json({ history });
  } catch (err) {
    console.error('Knowledge history error:', err.message);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// DELETE /api/knowledge/history/:id
router.delete('/history/:id', async (req, res) => {
  try {
    const qa = await KnowledgeQA.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!qa) return res.status(404).json({ error: 'History entry not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Knowledge history delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete history entry' });
  }
});

module.exports = router;
