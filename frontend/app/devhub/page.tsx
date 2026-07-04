'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Code2, Play, Square } from 'lucide-react';
import { streamDevHub } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import OutputPanel from '../../components/OutputPanel';
import Tabs from '../../components/Tabs';
import Button from '../../components/Button';
import { Input, Textarea, Label } from '../../components/Field';

type Mode = 'generate' | 'fix' | 'review';

const MODE_CONFIG: Record<Mode, { label: string; placeholder: string }> = {
  generate: {
    label: 'Generate code',
    placeholder: 'Describe what you want, e.g. "a function that reverses a linked list"',
  },
  fix: {
    label: 'Fix a bug',
    placeholder: 'Paste the broken code and/or the error message',
  },
  review: {
    label: 'Review code',
    placeholder: 'Paste the code you want reviewed',
  },
};

export default function DevHubPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('generate');
  const [language, setLanguage] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) router.push('/');
  }, [router]);

  function run() {
    if (!input.trim() || streaming) return;
    setOutput('');
    setErrorMsg('');
    setStreaming(true);

    controllerRef.current = streamDevHub(
      mode,
      input,
      language,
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
        title="Developer Hub"
        description="Generate, fix, or review code — streamed live from Groq."
        icon={<Code2 className="w-5 h-5" />}
      />

      <Tabs
        color="mint"
        value={mode}
        onChange={(m) => setMode(m)}
        options={(Object.keys(MODE_CONFIG) as Mode[]).map((m) => ({ value: m, label: MODE_CONFIG[m].label }))}
      />

      <div className="mb-4">
        <Label>Language (optional)</Label>
        <Input placeholder="e.g. Python, JavaScript, Java" value={language} onChange={(e) => setLanguage(e.target.value)} />
      </div>

      <div className="mb-4">
        <Label>{MODE_CONFIG[mode].label}</Label>
        <Textarea
          rows={6}
          className="font-mono"
          placeholder={MODE_CONFIG[mode].placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
        />
      </div>

      <div className="flex gap-2 mb-6">
        {streaming ? (
          <Button variant="danger" onClick={stop}>
            <Square className="w-3.5 h-3.5" />
            Stop
          </Button>
        ) : (
          <Button color="mint" onClick={run} disabled={!input.trim()}>
            <Play className="w-3.5 h-3.5" />
            Run
          </Button>
        )}
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      <OutputPanel content={output} streaming={streaming} mono />
    </main>
  );
}
