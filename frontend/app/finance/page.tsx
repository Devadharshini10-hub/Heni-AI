'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, Plus, Settings2, Sparkles, Trash2 } from 'lucide-react';
import {
  listExpenses,
  createExpense,
  deleteExpense,
  listBudgets,
  setBudget,
  getFinanceSummary,
  getFinanceInsights,
} from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import Button from '../../components/Button';
import { Input, Select } from '../../components/Field';

const CATEGORIES = [
  'food',
  'transport',
  'housing',
  'utilities',
  'entertainment',
  'health',
  'shopping',
  'education',
  'other',
];

type Expense = {
  _id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
};

type SummaryCategory = { category: string; spent: number; budget: number | null; overBudget: boolean };

export default function FinancePage() {
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<{ totalSpend: number; categories: SummaryCategory[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showBudgets, setShowBudgets] = useState(false);
  const [insights, setInsights] = useState('');
  const [loadingInsights, setLoadingInsights] = useState(false);

  const [form, setForm] = useState({ description: '', amount: '', category: 'other' });
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) {
      router.push('/');
      return;
    }
    refresh();
  }, [router]);

  async function refresh() {
    setLoading(true);
    setErrorMsg('');
    try {
      const [exp, sum, budgets] = await Promise.all([listExpenses(), getFinanceSummary(), listBudgets()]);
      setExpenses(exp);
      setSummary(sum);
      const drafts: Record<string, string> = {};
      for (const b of budgets) drafts[b.category] = String(b.monthlyLimit);
      setBudgetDrafts(drafts);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load finance data');
    } finally {
      setLoading(false);
    }
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;
    try {
      await createExpense({ ...form, amount: Number(form.amount) });
      setForm({ description: '', amount: '', category: 'other' });
      setShowForm(false);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add expense');
    }
  }

  async function removeExpense(id: string) {
    try {
      await deleteExpense(id);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete expense');
    }
  }

  async function saveBudget(category: string) {
    const val = budgetDrafts[category];
    if (val === undefined || val === '') return;
    try {
      await setBudget(category, Number(val));
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save budget');
    }
  }

  async function fetchInsights() {
    setLoadingInsights(true);
    setErrorMsg('');
    try {
      const result = await getFinanceInsights();
      setInsights(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate insights');
    } finally {
      setLoadingInsights(false);
    }
  }

  if (loading) return null;

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-4 py-6">
      <PageHeader
        title="Finance Hub"
        description="Track expenses, set budgets, get AI insights."
        icon={<Wallet className="w-5 h-5" />}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowBudgets((v) => !v)}>
              <Settings2 className="w-3.5 h-3.5" />
              Budgets
            </Button>
            <Button color="gold" size="sm" onClick={() => setShowForm((v) => !v)}>
              <Plus className="w-3.5 h-3.5" />
              {showForm ? 'Cancel' : 'Add Expense'}
            </Button>
          </div>
        }
      />

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      {summary && (
        <div className="glass rounded-2xl p-5 mb-6">
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">This month's spend</p>
          <p className="text-2xl font-display font-bold text-white mb-4">${summary.totalSpend.toLocaleString()}</p>
          <div className="space-y-2">
            {summary.categories
              .filter((c) => c.spent > 0 || c.budget !== null)
              .map((c) => (
                <div key={c.category} className="flex items-center gap-2.5 text-sm">
                  <span className="w-24 capitalize text-slate-300">{c.category}</span>
                  <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: c.budget ? `${Math.min(100, (c.spent / c.budget) * 100)}%` : c.spent > 0 ? '100%' : '0%',
                        background: c.overBudget
                          ? '#fb7185'
                          : 'linear-gradient(135deg, #8B5CF6, #EC4899)',
                      }}
                    />
                  </div>
                  <span className={`text-xs ${c.overBudget ? 'text-red-400 font-medium' : 'text-slate-400'}`}>
                    ${c.spent.toLocaleString()}
                    {c.budget !== null && ` / $${c.budget.toLocaleString()}`}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {showBudgets && (
        <div className="glass rounded-2xl p-5 mb-6 border-gradient-glow">
          <h3 className="text-sm font-medium text-slate-300 mb-3">Monthly budgets by category</h3>
          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => (
              <div key={c} className="flex items-center gap-2">
                <span className="text-sm capitalize w-24 text-slate-300">{c}</span>
                <Input
                  type="number"
                  className="flex-1"
                  placeholder="$ limit"
                  value={budgetDrafts[c] || ''}
                  onChange={(e) => setBudgetDrafts({ ...budgetDrafts, [c]: e.target.value })}
                  onBlur={() => saveBudget(c)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={submitExpense} className="glass rounded-2xl p-5 mb-6 grid grid-cols-2 gap-3 border-gradient-glow">
          <Input
            className="col-span-2"
            placeholder="Description *"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <Input
            type="number"
            placeholder="Amount ($) *"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Button color="gold" type="submit" className="col-span-2">
            Add Expense
          </Button>
        </form>
      )}

      <div className="flex justify-between items-center mb-3">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Recent expenses</h3>
        <button
          onClick={fetchInsights}
          disabled={loadingInsights || expenses.length === 0}
          className="flex items-center gap-1.5 text-sm text-gold-glow hover:underline disabled:opacity-40 disabled:no-underline"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {loadingInsights ? 'Analyzing…' : 'Get AI insights'}
        </button>
      </div>

      {insights && (
        <div className="bg-gold-glow/[0.08] border border-gold-glow/25 rounded-xl p-4 text-sm text-slate-200 whitespace-pre-wrap mb-4">
          {insights}
        </div>
      )}

      <div className="space-y-2">
        {expenses.length === 0 && <p className="text-sm text-slate-500">No expenses recorded yet.</p>}
        {expenses.map((exp) => (
          <div
            key={exp._id}
            className="glass rounded-xl p-3.5 flex justify-between items-center hover:shadow-glow-gold hover:border-gold-glow/30 transition-all"
          >
            <div>
              <p className="font-medium text-sm text-white">{exp.description}</p>
              <p className="text-xs text-slate-400 capitalize">
                {exp.category} · {new Date(exp.date).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-medium text-sm text-white">${exp.amount.toLocaleString()}</span>
              <button onClick={() => removeExpense(exp._id)} className="text-slate-500 hover:text-red-400 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
