'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Plus, Trash2 } from 'lucide-react';
import {
  listLeads,
  createLead,
  updateLead,
  addLeadNote,
  deleteLead,
  getCrmStats,
} from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import { Input, Select, Label } from '../../components/Field';

type Lead = {
  _id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: string;
  value: number;
  source: string;
  notes: { _id: string; text: string; createdAt: string }[];
};

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
};

export default function CrmPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<{ total: number; pipelineValue: number; wonValue: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [noteText, setNoteText] = useState('');

  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '', value: '', source: '' });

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
      const [l, s] = await Promise.all([listLeads(), getCrmStats()]);
      setLeads(l);
      setStats(s);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load CRM data');
    } finally {
      setLoading(false);
    }
  }

  async function submitNewLead(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await createLead({ ...form, value: form.value ? Number(form.value) : 0 });
      setForm({ name: '', company: '', email: '', phone: '', value: '', source: '' });
      setShowForm(false);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create lead');
    }
  }

  async function changeStatus(lead: Lead, status: string) {
    try {
      await updateLead(lead._id, { status });
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update lead');
    }
  }

  async function submitNote() {
    if (!selected || !noteText.trim()) return;
    try {
      const updated = await addLeadNote(selected._id, noteText);
      setSelected(updated);
      setNoteText('');
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add note');
    }
  }

  async function removeLead(id: string) {
    try {
      await deleteLead(id);
      setSelected(null);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete lead');
    }
  }

  if (loading) return null;

  return (
    <main className="min-h-screen max-w-6xl mx-auto px-4 py-6">
      <PageHeader
        title="CRM & Sales Hub"
        description="Track leads through your pipeline."
        icon={<Users className="w-5 h-5" />}
        action={
          <Button color="fuchsia" size="sm" onClick={() => setShowForm((v) => !v)}>
            <Plus className="w-3.5 h-3.5" />
            {showForm ? 'Cancel' : 'New Lead'}
          </Button>
        }
      />

      {stats && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Total Leads</p>
            <p className="text-2xl font-display font-bold text-white">{stats.total}</p>
          </div>
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Open Pipeline</p>
            <p className="text-2xl font-display font-bold text-white">${stats.pipelineValue.toLocaleString()}</p>
          </div>
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Won</p>
            <p className="text-2xl font-display font-bold text-mint-glow">${stats.wonValue.toLocaleString()}</p>
          </div>
        </div>
      )}

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      {showForm && (
        <form onSubmit={submitNewLead} className="glass rounded-2xl p-5 mb-6 grid grid-cols-2 gap-3 border-gradient-glow">
          <Input
            className="col-span-2"
            placeholder="Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input
            placeholder="Estimated value ($)"
            type="number"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
          />
          <Input
            className="col-span-2"
            placeholder="Source (e.g. referral, website)"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
          />
          <Button color="fuchsia" type="submit" className="col-span-2">
            Create Lead
          </Button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {STATUSES.map((status) => (
          <div key={status} className="glass rounded-2xl p-2.5 min-h-[200px]">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2.5 px-1.5">
              {STATUS_LABELS[status]} ({leads.filter((l) => l.status === status).length})
            </p>
            <div className="space-y-2">
              {leads
                .filter((l) => l.status === status)
                .map((lead) => (
                  <div
                    key={lead._id}
                    onClick={() => setSelected(lead)}
                    className="glass rounded-xl p-2.5 text-sm cursor-pointer hover:shadow-glow-fuchsia hover:border-fuchsia-glow/30 transition-all"
                  >
                    <p className="font-medium text-white">{lead.name}</p>
                    {lead.company && <p className="text-xs text-slate-400">{lead.company}</p>}
                    {lead.value > 0 && <p className="text-xs text-fuchsia-glow mt-1 font-medium">${lead.value.toLocaleString()}</p>}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name} maxWidth="max-w-md">
        {selected && (
          <>
            <div className="text-sm text-slate-400 space-y-1 mb-4">
              {selected.company && <p>Company: {selected.company}</p>}
              {selected.email && <p>Email: {selected.email}</p>}
              {selected.phone && <p>Phone: {selected.phone}</p>}
              {selected.value > 0 && <p>Value: ${selected.value.toLocaleString()}</p>}
              {selected.source && <p>Source: {selected.source}</p>}
            </div>

            <div className="mb-4">
              <Label>Status</Label>
              <Select
                value={selected.status}
                onChange={(e) => {
                  changeStatus(selected, e.target.value);
                  setSelected({ ...selected, status: e.target.value });
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="mb-4">
              <Label>Notes</Label>
              <div className="space-y-1.5 mb-2 max-h-32 overflow-y-auto">
                {selected.notes.map((n) => (
                  <p key={n._id} className="text-sm text-slate-300 bg-white/[0.04] rounded-lg p-2.5">
                    {n.text}
                  </p>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add a note..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitNote()}
                />
                <Button color="fuchsia" size="sm" onClick={submitNote}>
                  Add
                </Button>
              </div>
            </div>

            <Button variant="danger" size="sm" onClick={() => removeLead(selected._id)}>
              <Trash2 className="w-3.5 h-3.5" />
              Delete lead
            </Button>
          </>
        )}
      </Modal>
    </main>
  );
}
