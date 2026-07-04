const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

const Note = mongoose.model('LearningNote', noteSchema);

const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningNote', default: null },
    title: { type: String, required: true, trim: true },
    questions: { type: [quizQuestionSchema], required: true },
    attempts: [
      {
        score: { type: Number, required: true }, // correct count
        total: { type: Number, required: true },
        takenAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Quiz = mongoose.model('Quiz', quizSchema);

const flashcardSetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    noteId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningNote', default: null },
    title: { type: String, required: true, trim: true },
    cards: [
      {
        front: { type: String, required: true },
        back: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

const FlashcardSet = mongoose.model('FlashcardSet', flashcardSetSchema);

module.exports = { Note, Quiz, FlashcardSet };
