const express = require('express');
const { Expense, Budget, EXPENSE_CATEGORIES } = require('../models/Finance');
const { requireAuth } = require('../middleware/auth');
const { getAiCompletion } = require('../services/aiClient');

const router = express.Router();

router.use(requireAuth);

function monthBounds(monthStr) {
  // monthStr like "2026-06"; defaults to current month
  const [y, m] = (monthStr || new Date().toISOString().slice(0, 7)).split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);
  return { start, end };
}

// GET /api/finance/expenses?month=YYYY-MM&category=
router.get('/expenses', async (req, res) => {
  try {
    const { month, category } = req.query;
    const filter = { userId: req.userId };

    if (month) {
      const { start, end } = monthBounds(month);
      filter.date = { $gte: start, $lt: end };
    }
    if (category) filter.category = category;

    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.json({ expenses });
  } catch (err) {
    console.error('Finance list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// POST /api/finance/expenses
router.post('/expenses', async (req, res) => {
  try {
    const { description, amount, category, date, notes } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'description is required' });
    }
    if (amount === undefined || amount === null || isNaN(amount) || amount < 0) {
      return res.status(400).json({ error: 'amount must be a non-negative number' });
    }
    if (category && !EXPENSE_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of ${EXPENSE_CATEGORIES.join(', ')}` });
    }

    const expense = await Expense.create({
      userId: req.userId,
      description: description.trim(),
      amount,
      category: category || 'other',
      date: date ? new Date(date) : new Date(),
      notes: notes || '',
    });

    res.status(201).json({ expense });
  } catch (err) {
    console.error('Finance create error:', err.message);
    res.status(500).json({ error: 'Failed to create expense' });
  }
});

// PATCH /api/finance/expenses/:id
router.patch('/expenses/:id', async (req, res) => {
  try {
    const { description, amount, category, date, notes } = req.body;

    if (category && !EXPENSE_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of ${EXPENSE_CATEGORIES.join(', ')}` });
    }
    if (amount !== undefined && (isNaN(amount) || amount < 0)) {
      return res.status(400).json({ error: 'amount must be a non-negative number' });
    }

    const expense = await Expense.findOne({ _id: req.params.id, userId: req.userId });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    if (description !== undefined) expense.description = description.trim();
    if (amount !== undefined) expense.amount = amount;
    if (category !== undefined) expense.category = category;
    if (date !== undefined) expense.date = new Date(date);
    if (notes !== undefined) expense.notes = notes;

    await expense.save();
    res.json({ expense });
  } catch (err) {
    console.error('Finance update error:', err.message);
    res.status(500).json({ error: 'Failed to update expense' });
  }
});

// DELETE /api/finance/expenses/:id
router.delete('/expenses/:id', async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Finance delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete expense' });
  }
});

// GET /api/finance/budgets
router.get('/budgets', async (req, res) => {
  try {
    const budgets = await Budget.find({ userId: req.userId });
    res.json({ budgets });
  } catch (err) {
    console.error('Budget list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

// PUT /api/finance/budgets/:category  — upsert, since one budget per category
router.put('/budgets/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { monthlyLimit } = req.body;

    if (!EXPENSE_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of ${EXPENSE_CATEGORIES.join(', ')}` });
    }
    if (monthlyLimit === undefined || isNaN(monthlyLimit) || monthlyLimit < 0) {
      return res.status(400).json({ error: 'monthlyLimit must be a non-negative number' });
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.userId, category },
      { monthlyLimit },
      { upsert: true, new: true }
    );

    res.json({ budget });
  } catch (err) {
    console.error('Budget upsert error:', err.message);
    res.status(500).json({ error: 'Failed to save budget' });
  }
});

// GET /api/finance/summary?month=YYYY-MM — spend per category vs budget
router.get('/summary', async (req, res) => {
  try {
    const { month } = req.query;
    const { start, end } = monthBounds(month);

    const [expenses, budgets] = await Promise.all([
      Expense.find({ userId: req.userId, date: { $gte: start, $lt: end } }),
      Budget.find({ userId: req.userId }),
    ]);

    const spendByCategory = EXPENSE_CATEGORIES.reduce((acc, c) => ({ ...acc, [c]: 0 }), {});
    let totalSpend = 0;
    for (const e of expenses) {
      spendByCategory[e.category] = (spendByCategory[e.category] || 0) + e.amount;
      totalSpend += e.amount;
    }

    const budgetByCategory = {};
    for (const b of budgets) budgetByCategory[b.category] = b.monthlyLimit;

    const categories = EXPENSE_CATEGORIES.map((c) => ({
      category: c,
      spent: spendByCategory[c] || 0,
      budget: budgetByCategory[c] ?? null,
      overBudget: budgetByCategory[c] != null && spendByCategory[c] > budgetByCategory[c],
    }));

    res.json({ month: month || new Date().toISOString().slice(0, 7), totalSpend, categories });
  } catch (err) {
    console.error('Finance summary error:', err.message);
    res.status(500).json({ error: 'Failed to compute summary' });
  }
});

// POST /api/finance/insights?month=YYYY-MM — AI-generated spending insights
router.post('/insights', async (req, res) => {
  try {
    const { month } = req.query;
    const { start, end } = monthBounds(month);

    const expenses = await Expense.find({ userId: req.userId, date: { $gte: start, $lt: end } }).sort({
      date: -1,
    });

    if (expenses.length === 0) {
      return res.status(400).json({ error: 'No expenses recorded for this month yet' });
    }

    const budgets = await Budget.find({ userId: req.userId });
    const budgetSummary = budgets.map((b) => `${b.category}: limit $${b.monthlyLimit}/mo`).join('; ');

    const expenseLines = expenses
      .map((e) => `${e.date.toISOString().slice(0, 10)} | ${e.category} | $${e.amount} | ${e.description}`)
      .join('\n');

    const insights = await getAiCompletion([
      {
        role: 'system',
        content:
          'You are a personal finance assistant. Given a list of expenses (and ' +
          'optionally budget limits per category), identify spending patterns, ' +
          'flag categories that are over budget or trending high, and give 2-3 ' +
          'specific, actionable suggestions. Be concise and use Markdown with ' +
          'short headers. Do not invent numbers not present in the data.',
      },
      {
        role: 'user',
        content: `Budgets: ${budgetSummary || 'none set'}\n\nExpenses (date | category | amount | description):\n${expenseLines}`,
      },
    ]);

    res.json({ insights });
  } catch (err) {
    console.error('Finance insights error:', err.message);
    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'Groq access denied — likely a regional or account-level restriction on this API key.',
      });
    }
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

module.exports = router;
