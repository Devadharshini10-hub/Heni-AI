const express = require('express');
const Lead = require('../models/Lead');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

router.use(requireAuth);

// GET /api/crm/leads?status=&q=
router.get('/leads', async (req, res) => {
  try {
    const { status, q } = req.query;
    const filter = { userId: req.userId };
    if (status) filter.status = status;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { company: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const leads = await Lead.find(filter).sort({ updatedAt: -1 });
    res.json({ leads });
  } catch (err) {
    console.error('CRM list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

// GET /api/crm/stats — quick pipeline summary for a dashboard widget
router.get('/stats', async (req, res) => {
  try {
    const leads = await Lead.find({ userId: req.userId });
    const byStatus = STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
    let pipelineValue = 0;
    let wonValue = 0;

    for (const lead of leads) {
      byStatus[lead.status] = (byStatus[lead.status] || 0) + 1;
      if (lead.status === 'won') wonValue += lead.value || 0;
      else if (lead.status !== 'lost') pipelineValue += lead.value || 0;
    }

    res.json({ total: leads.length, byStatus, pipelineValue, wonValue });
  } catch (err) {
    console.error('CRM stats error:', err.message);
    res.status(500).json({ error: 'Failed to compute stats' });
  }
});

// POST /api/crm/leads
router.post('/leads', async (req, res) => {
  try {
    const { name, company, email, phone, status, value, source } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'name is required' });
    }
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of ${STATUSES.join(', ')}` });
    }

    const lead = await Lead.create({
      userId: req.userId,
      name: name.trim(),
      company: company || '',
      email: email || '',
      phone: phone || '',
      status: status || 'new',
      value: value || 0,
      source: source || '',
    });

    res.status(201).json({ lead });
  } catch (err) {
    console.error('CRM create error:', err.message);
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

// PATCH /api/crm/leads/:id
router.patch('/leads/:id', async (req, res) => {
  try {
    const { name, company, email, phone, status, value, source, lastContactedAt } = req.body;

    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of ${STATUSES.join(', ')}` });
    }

    const lead = await Lead.findOne({ _id: req.params.id, userId: req.userId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    if (name !== undefined) lead.name = name.trim();
    if (company !== undefined) lead.company = company;
    if (email !== undefined) lead.email = email;
    if (phone !== undefined) lead.phone = phone;
    if (status !== undefined) lead.status = status;
    if (value !== undefined) lead.value = value;
    if (source !== undefined) lead.source = source;
    if (lastContactedAt !== undefined) lead.lastContactedAt = lastContactedAt;

    await lead.save();
    res.json({ lead });
  } catch (err) {
    console.error('CRM update error:', err.message);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

// POST /api/crm/leads/:id/notes
router.post('/leads/:id/notes', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'text is required' });
    }

    const lead = await Lead.findOne({ _id: req.params.id, userId: req.userId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    lead.notes.push({ text: text.trim() });
    lead.lastContactedAt = new Date();
    await lead.save();

    res.status(201).json({ lead });
  } catch (err) {
    console.error('CRM note error:', err.message);
    res.status(500).json({ error: 'Failed to add note' });
  }
});

// DELETE /api/crm/leads/:id
router.delete('/leads/:id', async (req, res) => {
  try {
    const lead = await Lead.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('CRM delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

module.exports = router;
