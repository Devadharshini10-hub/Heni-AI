const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'],
      default: 'new',
    },
    value: { type: Number, default: 0, min: 0 }, // estimated deal value
    source: { type: String, trim: true, default: '' },
    notes: [noteSchema],
    lastContactedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

leadSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Lead', leadSchema);
