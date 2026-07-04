const express = require('express');
const Event = require('../models/Event');
const { requireAuth } = require('../middleware/auth');
const { getAiCompletion } = require('../services/aiClient');

const router = express.Router();

router.use(requireAuth);

// GET /api/calendar/events?from=&to=
router.get('/events', async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = { userId: req.userId };

    if (from || to) {
      filter.startTime = {};
      if (from) filter.startTime.$gte = new Date(from);
      if (to) filter.startTime.$lte = new Date(to);
    }

    const events = await Event.find(filter).sort({ startTime: 1 });
    res.json({ events });
  } catch (err) {
    console.error('Calendar list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// POST /api/calendar/events
router.post('/events', async (req, res) => {
  try {
    const { title, description, startTime, endTime, location, attendees } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }
    if (!startTime || !endTime) {
      return res.status(400).json({ error: 'startTime and endTime are required' });
    }
    if (new Date(endTime) <= new Date(startTime)) {
      return res.status(400).json({ error: 'endTime must be after startTime' });
    }

    const event = await Event.create({
      userId: req.userId,
      title: title.trim(),
      description: description || '',
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      location: location || '',
      attendees: Array.isArray(attendees) ? attendees : [],
    });

    res.status(201).json({ event });
  } catch (err) {
    console.error('Calendar create error:', err.message);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

// PATCH /api/calendar/events/:id
router.patch('/events/:id', async (req, res) => {
  try {
    const { title, description, startTime, endTime, location, attendees, meetingNotes } = req.body;

    const event = await Event.findOne({ _id: req.params.id, userId: req.userId });
    if (!event) return res.status(404).json({ error: 'Event not found' });

    if (title !== undefined) event.title = title.trim();
    if (description !== undefined) event.description = description;
    if (startTime !== undefined) event.startTime = new Date(startTime);
    if (endTime !== undefined) event.endTime = new Date(endTime);
    if (location !== undefined) event.location = location;
    if (attendees !== undefined) event.attendees = attendees;
    if (meetingNotes !== undefined) event.meetingNotes = meetingNotes;

    if (event.endTime <= event.startTime) {
      return res.status(400).json({ error: 'endTime must be after startTime' });
    }

    await event.save();
    res.json({ event });
  } catch (err) {
    console.error('Calendar update error:', err.message);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

// POST /api/calendar/events/:id/summarize-notes
// Takes the event's meetingNotes field and asks Groq (via backend-py) to summarize it.
router.post('/events/:id/summarize-notes', async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, userId: req.userId });
    if (!event) return res.status(404).json({ error: 'Event not found' });

    if (!event.meetingNotes || !event.meetingNotes.trim()) {
      return res.status(400).json({ error: 'This event has no meeting notes to summarize yet' });
    }

    const summary = await getAiCompletion([
      {
        role: 'system',
        content:
          'You summarize meeting notes into a short, clear summary: key decisions, ' +
          'action items (with owners if mentioned), and any open questions. Use ' +
          'Markdown with short headers. Be concise — this is a summary, not a rewrite.',
      },
      { role: 'user', content: event.meetingNotes },
    ]);

    event.notesSummary = summary;
    await event.save();

    res.json({ event });
  } catch (err) {
    console.error('Calendar summarize error:', err.message);
    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'Groq access denied — likely a regional or account-level restriction on this API key.',
      });
    }
    res.status(500).json({ error: 'Failed to summarize meeting notes' });
  }
});

// DELETE /api/calendar/events/:id
router.delete('/events/:id', async (req, res) => {
  try {
    const event = await Event.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Calendar delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

module.exports = router;
