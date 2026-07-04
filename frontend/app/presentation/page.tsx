'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Presentation, Sparkles, Square, FileCode, LayoutGrid, Copy, Check } from 'lucide-react';
import { streamPresentation } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import Button from '../../components/Button';
import { Input, Textarea, Select, Label } from '../../components/Field';

type Slide = { title: string; bullets: string[]; notes: string };

function parseSlides(markdown: string): Slide[] {
  const slides: Slide[] = [];
  const blocks = markdown.split(/(?=^## Slide \d+:)/m).filter((b) => b.trim());

  for (const block of blocks) {
    const titleMatch = block.match(/^## Slide \d+:\s*(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : 'Untitled Slide';

    const bullets = [...block.matchAll(/^- (.+)$/gm)].map((m) => m[1].trim());

    const notesMatch = block.match(/Speaker notes:\s*(.+)/);
    const notes = notesMatch ? notesMatch[1].trim() : '';

    slides.push({ title, bullets, notes });
  }

  return slides;
}

function SlideCard({ slide, index }: { slide: Slide; index: number }) {
  const [flipped, setFlipped] = useState(false);
  const hasNotes = !!slide.notes;

  return (
    <div className="flip-scene" style={{ minHeight: 170 }}>
      <div
        className={`flip-card ${flipped ? 'is-flipped' : ''}`}
        role={hasNotes ? 'button' : undefined}
        tabIndex={hasNotes ? 0 : undefined}
        onClick={() => hasNotes && setFlipped((f) => !f)}
      >
        <div className="flip-face glass rounded-2xl p-5 hover:shadow-glow-flare hover:border-flare-glow/30 transition-all cursor-pointer">
          <p className="text-xs text-flare-glow font-semibold uppercase tracking-wide mb-1.5">Slide {index + 1}</p>
          <h3 className="font-display font-bold text-white mb-2">{slide.title}</h3>
          {slide.bullets.length > 0 && (
            <ul className="list-disc list-inside text-sm text-slate-300 space-y-0.5">
              {slide.bullets.map((b, bi) => (
                <li key={bi}>{b}</li>
              ))}
            </ul>
          )}
          {hasNotes && <p className="text-[11px] text-slate-500 mt-2.5">Click for speaker notes →</p>}
        </div>
        <div className="flip-face flip-face-back glass-strong rounded-2xl p-5 border-gradient-glow cursor-pointer">
          <p className="text-xs text-flare-glow font-semibold uppercase tracking-wide mb-2">Speaker notes</p>
          <p className="text-sm text-slate-200 leading-relaxed">{slide.notes}</p>
        </div>
      </div>
    </div>
  );
}

export default function PresentationPage() {
  const router = useRouter();
  const [topic, setTopic] = useState('');
  const [numSlides, setNumSlides] = useState('');
  const [audience, setAudience] = useState('');
  const [tone, setTone] = useState('professional');
  const [rawOutput, setRawOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [viewMode, setViewMode] = useState<'slides' | 'raw'>('slides');
  const [copied, setCopied] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) router.push('/');
  }, [router]);

  function run() {
    if (!topic.trim() || streaming) return;

    setRawOutput('');
    setErrorMsg('');
    setStreaming(true);

    controllerRef.current = streamPresentation(
      topic,
      { numSlides: numSlides ? Number(numSlides) : undefined, audience, tone },
      (chunk) => setRawOutput((prev) => prev + chunk),
      (err) => {
        setErrorMsg(err);
        setStreaming(false);
      },
      () => setStreaming(false)
    );
  }

  function stop() {
    controllerRef.current?.abort();
    setStreaming(false);
  }

  function copyOutput() {
    if (!rawOutput) return;
    navigator.clipboard.writeText(rawOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const slides = rawOutput ? parseSlides(rawOutput) : [];

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-4 py-6">
      <PageHeader
        title="Presentation Studio"
        description="Generate a slide-by-slide outline — streamed live from Groq."
        icon={<Presentation className="w-5 h-5" />}
      />

      <div className="mb-4">
        <Label>Topic</Label>
        <Textarea
          rows={3}
          placeholder='e.g. "Quarterly results review for the engineering team"'
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={streaming}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div>
          <Label>Number of slides</Label>
          <Input
            type="number"
            placeholder="e.g. 8"
            value={numSlides}
            onChange={(e) => setNumSlides(e.target.value)}
            disabled={streaming}
          />
        </div>
        <div>
          <Label>Audience</Label>
          <Input
            placeholder="e.g. executives, students"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            disabled={streaming}
          />
        </div>
        <div>
          <Label>Tone</Label>
          <Select value={tone} onChange={(e) => setTone(e.target.value)} disabled={streaming}>
            {['professional', 'casual', 'persuasive', 'academic', 'inspirational'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {streaming ? (
          <Button variant="danger" onClick={stop}>
            <Square className="w-3.5 h-3.5" />
            Stop
          </Button>
        ) : (
          <Button color="flare" onClick={run} disabled={!topic.trim()}>
            <Sparkles className="w-3.5 h-3.5" />
            Generate Outline
          </Button>
        )}
        {rawOutput && !streaming && (
          <>
            <Button variant="secondary" onClick={() => setViewMode((v) => (v === 'slides' ? 'raw' : 'slides'))}>
              {viewMode === 'slides' ? <FileCode className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
              {viewMode === 'slides' ? 'View raw Markdown' : 'View as slides'}
            </Button>
            <Button variant="secondary" onClick={copyOutput}>
              {copied ? <Check className="w-3.5 h-3.5 text-mint-glow" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </>
        )}
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      {streaming && !rawOutput && (
        <p className="text-sm text-slate-500 flex items-center gap-2">
          <span className="inline-flex gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
          </span>
          Writing the outline…
        </p>
      )}

      {rawOutput && viewMode === 'raw' && (
        <div className="glass rounded-2xl p-5 text-sm text-slate-200 whitespace-pre-wrap overflow-x-auto">
          {rawOutput}
        </div>
      )}

      {rawOutput && viewMode === 'slides' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {slides.map((slide, i) => (
            <SlideCard key={i} slide={slide} index={i} />
          ))}
        </div>
      )}
    </main>
  );
}
