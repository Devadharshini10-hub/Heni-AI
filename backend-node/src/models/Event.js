const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    location: { type: String, trim: true, default: '' }, // physical address or meeting link
    attendees: [{ type: String, trim: true }], // free-text names/emails, no separate model needed
    meetingNotes: { type: String, trim: true, default: '' },
    notesSummary: { type: String, trim: true, default: '' }, // Groq-generated summary of meetingNotes
  },
  { timestamps: true }
);

eventSchema.index({ userId: 1, startTime: 1 });

module.exports = mongoose.model('Event', eventSchema);
