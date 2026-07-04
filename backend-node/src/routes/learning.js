const express = require('express');
const axios = require('axios');
const { Note, Quiz, FlashcardSet } = require('../models/Learning');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const PY_API_URL = process.env.PY_API_URL || 'http://backend-py:8000';

router.use(requireAuth);

// ---- Notes ----

// GET /api/learning/notes
router.get('/notes', async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json({ notes });
  } catch (err) {
    console.error('Learning notes list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// POST /api/learning/notes
router.post('/notes', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: 'title is required' });
    if (!content || !content.trim()) return res.status(400).json({ error: 'content is required' });

    const note = await Note.create({ userId: req.userId, title: title.trim(), content });
    res.status(201).json({ note });
  } catch (err) {
    console.error('Learning note create error:', err.message);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// DELETE /api/learning/notes/:id
router.delete('/notes/:id', async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Learning note delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// ---- Quizzes ----

// POST /api/learning/quizzes/generate  { noteId? , notes?, title, numQuestions }
router.post('/quizzes/generate', async (req, res) => {
  try {
    const { noteId, notes, title, numQuestions } = req.body;

    let noteText = notes;
    if (!noteText && noteId) {
      const note = await Note.findOne({ _id: noteId, userId: req.userId });
      if (!note) return res.status(404).json({ error: 'Note not found' });
      noteText = note.content;
    }
    if (!noteText || !noteText.trim()) {
      return res.status(400).json({ error: 'Provide either notes text or a valid noteId' });
    }

    const { data } = await axios.post(
      `${PY_API_URL}/api/learning/quiz`,
      { notes: noteText, num_questions: numQuestions || 5 },
      { timeout: 30000 }
    );

    const quiz = await Quiz.create({
      userId: req.userId,
      noteId: noteId || null,
      title: title || 'Generated Quiz',
      questions: data.questions.map((q) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correct_index,
        explanation: q.explanation || '',
      })),
    });

    res.status(201).json({ quiz });
  } catch (err) {
    console.error('Quiz generate error:', err.message);
    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'Groq access denied — likely a regional or account-level restriction on this API key.',
      });
    }
    if (err.response?.data?.detail) {
      return res.status(err.response.status || 500).json({ error: err.response.data.detail });
    }
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

// GET /api/learning/quizzes
router.get('/quizzes', async (req, res) => {
  try {
    const quizzes = await Quiz.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ quizzes });
  } catch (err) {
    console.error('Quiz list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch quizzes' });
  }
});

// GET /api/learning/quizzes/:id
router.get('/quizzes/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json({ quiz });
  } catch (err) {
    console.error('Quiz get error:', err.message);
    res.status(500).json({ error: 'Failed to fetch quiz' });
  }
});

// POST /api/learning/quizzes/:id/attempts  { answers: [number, ...] }
router.post('/quizzes/:id/attempts', async (req, res) => {
  try {
    const { answers } = req.body;
    const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.userId });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({ error: `answers must be an array of ${quiz.questions.length} indices` });
    }

    let score = 0;
    quiz.questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) score += 1;
    });

    quiz.attempts.push({ score, total: quiz.questions.length });
    await quiz.save();

    res.status(201).json({ score, total: quiz.questions.length, quiz });
  } catch (err) {
    console.error('Quiz attempt error:', err.message);
    res.status(500).json({ error: 'Failed to record attempt' });
  }
});

// DELETE /api/learning/quizzes/:id
router.delete('/quizzes/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Quiz delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete quiz' });
  }
});

// ---- Flashcards ----

// POST /api/learning/flashcards/generate  { noteId?, notes?, title, numCards }
router.post('/flashcards/generate', async (req, res) => {
  try {
    const { noteId, notes, title, numCards } = req.body;

    let noteText = notes;
    if (!noteText && noteId) {
      const note = await Note.findOne({ _id: noteId, userId: req.userId });
      if (!note) return res.status(404).json({ error: 'Note not found' });
      noteText = note.content;
    }
    if (!noteText || !noteText.trim()) {
      return res.status(400).json({ error: 'Provide either notes text or a valid noteId' });
    }

    const { data } = await axios.post(
      `${PY_API_URL}/api/learning/flashcards`,
      { notes: noteText, num_cards: numCards || 10 },
      { timeout: 30000 }
    );

    const flashcardSet = await FlashcardSet.create({
      userId: req.userId,
      noteId: noteId || null,
      title: title || 'Generated Flashcards',
      cards: data.flashcards,
    });

    res.status(201).json({ flashcardSet });
  } catch (err) {
    console.error('Flashcard generate error:', err.message);
    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'Groq access denied — likely a regional or account-level restriction on this API key.',
      });
    }
    if (err.response?.data?.detail) {
      return res.status(err.response.status || 500).json({ error: err.response.data.detail });
    }
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
});

// GET /api/learning/flashcards
router.get('/flashcards', async (req, res) => {
  try {
    const sets = await FlashcardSet.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ flashcardSets: sets });
  } catch (err) {
    console.error('Flashcard list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch flashcard sets' });
  }
});

// DELETE /api/learning/flashcards/:id
router.delete('/flashcards/:id', async (req, res) => {
  try {
    const set = await FlashcardSet.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!set) return res.status(404).json({ error: 'Flashcard set not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Flashcard delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete flashcard set' });
  }
});

module.exports = router;
