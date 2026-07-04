'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Sparkles, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  listNotes,
  createNote,
  deleteNote,
  generateQuiz,
  listQuizzes,
  submitQuizAttempt,
  deleteQuiz,
  generateFlashcards,
  listFlashcardSets,
  deleteFlashcardSet,
} from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import Modal from '../../components/Modal';
import Tabs from '../../components/Tabs';
import Button from '../../components/Button';
import { Input, Textarea, Select, Label } from '../../components/Field';

type Note = { _id: string; title: string; content: string };
type Quiz = {
  _id: string;
  title: string;
  questions: { question: string; options: string[]; correctIndex: number; explanation: string }[];
  attempts: { score: number; total: number; takenAt: string }[];
};
type FlashcardSet = { _id: string; title: string; cards: { front: string; back: string }[] };

type Tab = 'notes' | 'quizzes' | 'flashcards';

export default function LearningPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('notes');
  const [notes, setNotes] = useState<Note[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [noteForm, setNoteForm] = useState({ title: '', content: '' });
  const [genFrom, setGenFrom] = useState<{ noteId: string; notesText: string; title: string }>({
    noteId: '',
    notesText: '',
    title: '',
  });
  const [generating, setGenerating] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizResult, setQuizResult] = useState<{ score: number; total: number } | null>(null);

  const [activeSet, setActiveSet] = useState<FlashcardSet | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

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
      const [n, q, f] = await Promise.all([listNotes(), listQuizzes(), listFlashcardSets()]);
      setNotes(n);
      setQuizzes(q);
      setFlashcardSets(f);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load learning data');
    } finally {
      setLoading(false);
    }
  }

  async function submitNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteForm.title.trim() || !noteForm.content.trim()) return;
    try {
      await createNote(noteForm.title, noteForm.content);
      setNoteForm({ title: '', content: '' });
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save note');
    }
  }

  async function removeNote(id: string) {
    try {
      await deleteNote(id);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete note');
    }
  }

  async function doGenerateQuiz() {
    setGenerating(true);
    setErrorMsg('');
    try {
      const params = genFrom.noteId
        ? { noteId: genFrom.noteId, title: genFrom.title || undefined }
        : { notes: genFrom.notesText, title: genFrom.title || undefined };
      await generateQuiz(params);
      setGenFrom({ noteId: '', notesText: '', title: '' });
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  }

  async function doGenerateFlashcards() {
    setGenerating(true);
    setErrorMsg('');
    try {
      const params = genFrom.noteId
        ? { noteId: genFrom.noteId, title: genFrom.title || undefined }
        : { notes: genFrom.notesText, title: genFrom.title || undefined };
      await generateFlashcards(params);
      setGenFrom({ noteId: '', notesText: '', title: '' });
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate flashcards');
    } finally {
      setGenerating(false);
    }
  }

  function startQuiz(quiz: Quiz) {
    setActiveQuiz(quiz);
    setQuizAnswers(new Array(quiz.questions.length).fill(-1));
    setQuizResult(null);
  }

  async function finishQuiz() {
    if (!activeQuiz) return;
    try {
      const result = await submitQuizAttempt(activeQuiz._id, quizAnswers);
      setQuizResult({ score: result.score, total: result.total });
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit quiz');
    }
  }

  async function removeQuiz(id: string) {
    try {
      await deleteQuiz(id);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete quiz');
    }
  }

  async function removeFlashcardSet(id: string) {
    try {
      await deleteFlashcardSet(id);
      refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete flashcard set');
    }
  }

  if (loading) return null;

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-4 py-6">
      <PageHeader
        title="Learning Hub"
        description="Save notes, then generate quizzes or flashcards from them."
        icon={<GraduationCap className="w-5 h-5" />}
      />

      <Tabs
        color="violet"
        value={tab}
        onChange={(t) => setTab(t)}
        options={[
          { value: 'notes', label: 'Notes' },
          { value: 'quizzes', label: 'Quizzes' },
          { value: 'flashcards', label: 'Flashcards' },
        ]}
      />

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      {tab === 'notes' && (
        <>
          <form onSubmit={submitNote} className="glass rounded-2xl p-5 mb-6 border-gradient-glow">
            <Input
              className="mb-2.5"
              placeholder="Note title"
              value={noteForm.title}
              onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
            />
            <Textarea
              className="mb-3"
              rows={5}
              placeholder="Paste or write your notes here..."
              value={noteForm.content}
              onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
            />
            <Button color="violet" type="submit">
              Save Note
            </Button>
          </form>

          <div className="space-y-2">
            {notes.map((n) => (
              <div key={n._id} className="glass rounded-xl p-3.5">
                <div className="flex justify-between items-start mb-1">
                  <p className="font-medium text-sm text-white">{n.title}</p>
                  <button onClick={() => removeNote(n._id)} className="text-slate-500 hover:text-red-400 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2">{n.content}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {(tab === 'quizzes' || tab === 'flashcards') && (
        <div className="glass rounded-2xl p-5 mb-6 border-gradient-glow">
          <h3 className="text-sm font-medium text-slate-200 mb-3">
            Generate {tab === 'quizzes' ? 'a quiz' : 'flashcards'}
          </h3>
          <Select
            className="mb-2.5"
            value={genFrom.noteId}
            onChange={(e) => setGenFrom({ ...genFrom, noteId: e.target.value })}
          >
            <option value="">— Paste notes manually instead —</option>
            {notes.map((n) => (
              <option key={n._id} value={n._id}>
                {n.title}
              </option>
            ))}
          </Select>
          {!genFrom.noteId && (
            <Textarea
              className="mb-2.5"
              rows={4}
              placeholder="Paste notes to generate from..."
              value={genFrom.notesText}
              onChange={(e) => setGenFrom({ ...genFrom, notesText: e.target.value })}
            />
          )}
          <Input
            className="mb-3"
            placeholder={`Title for this ${tab === 'quizzes' ? 'quiz' : 'flashcard set'} (optional)`}
            value={genFrom.title}
            onChange={(e) => setGenFrom({ ...genFrom, title: e.target.value })}
          />
          <Button
            color="violet"
            onClick={tab === 'quizzes' ? doGenerateQuiz : doGenerateFlashcards}
            disabled={generating || (!genFrom.noteId && !genFrom.notesText.trim())}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? 'Generating…' : `Generate ${tab === 'quizzes' ? 'Quiz' : 'Flashcards'}`}
          </Button>
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="space-y-2">
          {quizzes.map((q) => (
            <div
              key={q._id}
              className="glass rounded-xl p-3.5 flex justify-between items-center hover:shadow-glow-violet hover:border-violet-glow/30 transition-all"
            >
              <div>
                <p className="font-medium text-sm text-white">{q.title}</p>
                <p className="text-xs text-slate-400">
                  {q.questions.length} questions
                  {q.attempts.length > 0 &&
                    ` · Best: ${Math.max(...q.attempts.map((a) => a.score))}/${q.questions.length}`}
                </p>
              </div>
              <div className="flex gap-3 items-center">
                <button onClick={() => startQuiz(q)} className="text-violet-glow text-sm font-medium hover:underline">
                  Take quiz
                </button>
                <button onClick={() => removeQuiz(q._id)} className="text-slate-500 hover:text-red-400 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'flashcards' && (
        <div className="space-y-2">
          {flashcardSets.map((s) => (
            <div
              key={s._id}
              className="glass rounded-xl p-3.5 flex justify-between items-center hover:shadow-glow-violet hover:border-violet-glow/30 transition-all"
            >
              <div>
                <p className="font-medium text-sm text-white">{s.title}</p>
                <p className="text-xs text-slate-400">{s.cards.length} cards</p>
              </div>
              <div className="flex gap-3 items-center">
                <button
                  onClick={() => {
                    setActiveSet(s);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className="text-violet-glow text-sm font-medium hover:underline"
                >
                  Review
                </button>
                <button onClick={() => removeFlashcardSet(s._id)} className="text-slate-500 hover:text-red-400 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quiz-taking modal */}
      <Modal open={!!activeQuiz} onClose={() => setActiveQuiz(null)} title={activeQuiz?.title}>
        {activeQuiz && (
          quizResult ? (
            <div className="text-center py-6">
              <p className="text-3xl font-display font-bold text-signature-gradient mb-2">
                {quizResult.score}/{quizResult.total}
              </p>
              <p className="text-sm text-slate-400 mb-4">
                {quizResult.score === quizResult.total ? 'Perfect score!' : 'Keep practicing.'}
              </p>
              <Button color="violet" onClick={() => setActiveQuiz(null)}>
                Close
              </Button>
            </div>
          ) : (
            <>
              {activeQuiz.questions.map((q, qi) => (
                <div key={qi} className="mb-4">
                  <p className="text-sm font-medium text-slate-200 mb-2">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oi) => (
                      <label
                        key={oi}
                        className={`block text-sm rounded-xl px-3 py-2.5 cursor-pointer border transition-colors ${
                          quizAnswers[qi] === oi
                            ? 'border-violet-glow/50 bg-violet-glow/10 text-white'
                            : 'border-white/10 text-slate-300 hover:border-white/20'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${qi}`}
                          className="mr-2"
                          checked={quizAnswers[qi] === oi}
                          onChange={() => {
                            const next = [...quizAnswers];
                            next[qi] = oi;
                            setQuizAnswers(next);
                          }}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <Button color="violet" onClick={finishQuiz} disabled={quizAnswers.includes(-1)}>
                Submit
              </Button>
            </>
          )
        )}
      </Modal>

      {/* Flashcard review modal — uses the real 3D flip mechanics */}
      <Modal open={!!activeSet} onClose={() => setActiveSet(null)} title={activeSet?.title} maxWidth="max-w-md">
        {activeSet && (
          <>
            <div className="flip-scene mb-4" style={{ minHeight: 180 }}>
              <div
                className={`flip-card ${flipped ? 'is-flipped' : ''}`}
                onClick={() => setFlipped((f) => !f)}
                role="button"
                tabIndex={0}
              >
                <div className="flip-face rounded-2xl p-8 flex items-center justify-center text-center cursor-pointer border-gradient-glow bg-violet-glow/[0.07]">
                  <p className="text-base text-white">{activeSet.cards[cardIndex].front}</p>
                </div>
                <div className="flip-face flip-face-back rounded-2xl p-8 flex items-center justify-center text-center cursor-pointer border-gradient-glow bg-fuchsia-glow/[0.08]">
                  <p className="text-base text-white">{activeSet.cards[cardIndex].back}</p>
                </div>
              </div>
            </div>

            <p className="text-center text-xs text-slate-500 mb-4">
              Card {cardIndex + 1} of {activeSet.cards.length} — click card to flip
            </p>

            <div className="flex justify-between">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCardIndex((i) => Math.max(0, i - 1));
                  setFlipped(false);
                }}
                disabled={cardIndex === 0}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCardIndex((i) => Math.min(activeSet.cards.length - 1, i + 1));
                  setFlipped(false);
                }}
                disabled={cardIndex === activeSet.cards.length - 1}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </>
        )}
      </Modal>
    </main>
  );
}
