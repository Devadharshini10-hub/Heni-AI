'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Sparkles, Square } from 'lucide-react';
import { streamEmail } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import OutputPanel from '../../components/OutputPanel';
import Tabs from '../../components/Tabs';
import Button from '../../components/Button';
import { Input, Textarea, Select, Label } from '../../components/Field';

type Mode = 'draft' | 'reply';

const MODE_CONFIG: Record<Mode, { label: string; contentLabel: string; placeholder: string }> = {
  draft: {
    label: 'Draft new email',
    contentLabel: "What's the email about?",
    placeholder: 'e.g. "Follow up with a client after a product demo, ask about next steps"',
  },
  reply: {
    label: 'Suggest a reply',
    contentLabel: "Paste the email you're replying to",
    placeholder: 'Paste the full incoming email here...',
  },
};

const TONE_OPTIONS = ['professional', 'casual', 'friendly', 'formal', 'persuasive', 'apologetic'];

export default function EmailPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('draft');
  const [content, setContent] = useState('');
  const [tone, setTone] = useState('professional');
  const [instructions, setInstructions] = useState('');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) router.push('/');
  }, [router]);

  function run() {
    if (!content.trim() || streaming) return;
    setOutput('');
    setErrorMsg('');
    setStreaming(true);

    controllerRef.current = streamEmail(
      mode,
      content,
      { tone, instructions },
      (chunk) => setOutput((prev) => prev + chunk),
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

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-4 py-6">
      <PageHeader
        title="Smart Email Center"
        description="Draft new emails or get reply suggestions — streamed live from Groq."
        icon={<Mail className="w-5 h-5" />}
      />

      <Tabs
        color="gold"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setOutput('');
          setErrorMsg('');
        }}
        options={(Object.keys(MODE_CONFIG) as Mode[]).map((m) => ({ value: m, label: MODE_CONFIG[m].label }))}
      />

      <div className="mb-4">
        <Label>{MODE_CONFIG[mode].contentLabel}</Label>
        <Textarea
          rows={mode === 'reply' ? 8 : 4}
          placeholder={MODE_CONFIG[mode].placeholder}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={streaming}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <div>
          <Label>Tone</Label>
          <Select value={tone} onChange={(e) => setTone(e.target.value)} disabled={streaming}>
            {TONE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>{mode === 'draft' ? 'Extra instructions (optional)' : 'How should I respond? (optional)'}</Label>
          <Input
            placeholder={mode === 'draft' ? 'e.g. keep it under 100 words' : 'e.g. decline politely, propose next week instead'}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            disabled={streaming}
          />
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        {streaming ? (
          <Button variant="danger" onClick={stop}>
            <Square className="w-3.5 h-3.5" />
            Stop
          </Button>
        ) : (
          <Button color="gold" onClick={run} disabled={!content.trim()}>
            <Sparkles className="w-3.5 h-3.5" />
            {mode === 'draft' ? 'Draft email' : 'Suggest replies'}
          </Button>
        )}
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      <OutputPanel content={output} streaming={streaming} />
    </main>
  );
}
