const mongoose = require('mongoose');

const knowledgeQASchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    docId: { type: String, required: true, index: true }, // FAISS doc_id from backend-py (in-memory store)
    filename: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    sourcesUsed: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

knowledgeQASchema.index({ userId: 1, docId: 1, createdAt: -1 });

const KnowledgeQA = mongoose.model('KnowledgeQA', knowledgeQASchema);

module.exports = { KnowledgeQA };
