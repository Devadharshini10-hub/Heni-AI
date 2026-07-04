'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Plus, Sparkles, Trash2 } from 'lucide-react';
import { listEvents, createEvent, updateEvent, summarizeEventNotes, deleteEvent } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import { Input, Textarea, Label } from '../../components/Field';

type Evt = {
  _id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  location: string;
  attendees: string[];
  meetingNotes: string;
  notesSummary: string;
};

export default function CalendarPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Evt[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Evt | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    location: '',
    attendees: '',
  });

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
      const evts = await listEvents();
      setEvents(evts);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  async function submitNewEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.startTime || !form.endTime) return;
    try {
      await createEvent({
        ...form,
        attendees: form.attendees ? form.attendees.split(',').map((a) => a.trim()) : [],
      });
      setForm({ title: '', description: '', startTime: '', endTime: '', location: '', attendees: '' });
      setShowForm(false);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create event');
    }
  }

  function openEvent(evt: Evt) {
    setSelected(evt);
    setNotesDraft(evt.meetingNotes || '');
  }

  async function saveNotes() {
    if (!selected) return;
    try {
      const updated = await updateEvent(selected._id, { meetingNotes: notesDraft });
      setSelected(updated);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save notes');
    }
  }

  async function summarize() {
    if (!selected) return;
    setSummarizing(true);
    setErrorMsg('');
    try {
      const updated = await summarizeEventNotes(selected._id);
      setSelected(updated);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to summarize notes');
    } finally {
      setSummarizing(false);
    }
  }

  async function removeEvent(id: string) {
    try {
      await deleteEvent(id);
      setSelected(null);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete event');
    }
  }

  function fmt(dt: string) {
    return new Date(dt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  }

  if (loading) return null;

  const upcoming = events.filter((e) => new Date(e.endTime) >= new Date());
  const past = events.filter((e) => new Date(e.endTime) < new Date());

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-4 py-6">
      <PageHeader
        title="Calendar & Meetings"
        description="Schedule events, capture meeting notes, summarize with AI."
        icon={<CalendarDays className="w-5 h-5" />}
        action={
          <Button color="mint" size="sm" onClick={() => setShowForm((v) => !v)}>
            <Plus className="w-3.5 h-3.5" />
            {showForm ? 'Cancel' : 'New Event'}
          </Button>
        }
      />

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      {showForm && (
        <form onSubmit={submitNewEvent} className="glass rounded-2xl p-5 mb-6 grid grid-cols-2 gap-3 border-gradient-glow">
          <Input
            className="col-span-2"
            placeholder="Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <div>
            <Label>Start *</Label>
            <Input
              type="datetime-local"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>End *</Label>
            <Input
              type="datetime-local"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              required
            />
          </div>
          <Input
            className="col-span-2"
            placeholder="Location or meeting link"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <Input
            className="col-span-2"
            placeholder="Attendees (comma-separated)"
            value={form.attendees}
            onChange={(e) => setForm({ ...form, attendees: e.target.value })}
          />
          <Textarea
            className="col-span-2"
            placeholder="Description (optional)"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Button color="mint" type="submit" className="col-span-2">
            Create Event
          </Button>
        </form>
      )}

      <h3 className="text-xs font-semibold text-slate-500 mb-2.5 uppercase tracking-wide">Upcoming</h3>
      <div className="space-y-2 mb-6">
        {upcoming.length === 0 && <p className="text-sm text-slate-500">No upcoming events.</p>}
        {upcoming.map((evt) => (
          <div
            key={evt._id}
            onClick={() => openEvent(evt)}
            className="glass rounded-xl p-3.5 cursor-pointer hover:shadow-glow-mint hover:border-mint-glow/30 transition-all flex justify-between items-center"
          >
            <div>
              <p className="font-medium text-sm text-white">{evt.title}</p>
              <p className="text-xs text-slate-400">
                {fmt(evt.startTime)} — {fmt(evt.endTime)}
              </p>
            </div>
            {evt.location && <p className="text-xs text-slate-500">{evt.location}</p>}
          </div>
        ))}
      </div>

      {past.length > 0 && (
        <>
          <h3 className="text-xs font-semibold text-slate-500 mb-2.5 uppercase tracking-wide">Past</h3>
          <div className="space-y-2">
            {past.map((evt) => (
              <div
                key={evt._id}
                onClick={() => openEvent(evt)}
                className="bg-white/[0.03] border border-white/10 rounded-xl p-3.5 cursor-pointer hover:border-white/20 transition-colors opacity-60"
              >
                <p className="font-medium text-sm text-white">{evt.title}</p>
                <p className="text-xs text-slate-400">{fmt(evt.startTime)}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title}>
        {selected && (
          <>
            <p className="text-sm text-slate-400 mb-4">
              {fmt(selected.startTime)} — {fmt(selected.endTime)}
              {selected.location && ` · ${selected.location}`}
            </p>

            {selected.description && <p className="text-sm text-slate-300 mb-4">{selected.description}</p>}

            {selected.attendees.length > 0 && (
              <p className="text-sm text-slate-400 mb-4">Attendees: {selected.attendees.join(', ')}</p>
            )}

            <div className="mb-4">
              <Label>Meeting notes</Label>
              <Textarea rows={4} value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
              <div className="flex gap-2 mt-2">
                <Button variant="secondary" size="sm" onClick={saveNotes}>
                  Save notes
                </Button>
                <Button color="mint" size="sm" onClick={summarize} disabled={summarizing || !notesDraft.trim()}>
                  <Sparkles className="w-3.5 h-3.5" />
                  {summarizing ? 'Summarizing…' : 'Summarize with AI'}
                </Button>
              </div>
            </div>

            {selected.notesSummary && (
              <div className="mb-4">
                <Label>AI Summary</Label>
                <div className="bg-mint-glow/[0.08] border border-mint-glow/25 rounded-xl p-3 text-sm text-slate-200 whitespace-pre-wrap">
                  {selected.notesSummary}
                </div>
              </div>
            )}

            <Button variant="danger" size="sm" onClick={() => removeEvent(selected._id)}>
              <Trash2 className="w-3.5 h-3.5" />
              Delete event
            </Button>
          </>
        )}
      </Modal>
    </main>
  );
}
