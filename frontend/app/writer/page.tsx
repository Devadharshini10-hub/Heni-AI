'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PenTool, Sparkles, Square } from 'lucide-react';
import { streamWriter } from '../../lib/api';
import PageHeader from '../../components/PageHeader';
import ErrorBanner from '../../components/ErrorBanner';
import OutputPanel from '../../components/OutputPanel';
import Tabs from '../../components/Tabs';
import Button from '../../components/Button';
import { Input, Textarea, Select, Label } from '../../components/Field';

type ContentType = 'blog_post' | 'social_post' | 'email';

const TYPE_CONFIG: Record<ContentType, { label: string; placeholder: string }> = {
  blog_post: {
    label: 'Blog post',
    placeholder: 'What should the blog post be about? e.g. "Why small teams should adopt CI/CD early"',
  },
  social_post: {
    label: 'Social post',
    placeholder: 'What\'s the post about? e.g. "Announcing our v2 launch"',
  },
  email: {
    label: 'Email',
    placeholder: 'What\'s the email about? e.g. "Following up after a product demo"',
  },
};

const TONE_OPTIONS = ['professional', 'casual', 'persuasive', 'friendly', 'formal', 'playful'];

export default function WriterPage() {
  const router = useRouter();
  const [contentType, setContentType] = useState<ContentType>('blog_post');
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('');
  const [audience, setAudience] = useState('');
  const [keywords, setKeywords] = useState('');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) router.push('/');
  }, [router]);

  function run() {
    if (!topic.trim() || streaming) return;
    setOutput('');
    setErrorMsg('');
    setStreaming(true);

    controllerRef.current = streamWriter(
      contentType,
      topic,
      { tone, length, audience, keywords },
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
        title="Content Studio"
        description="Generate blog posts, social posts, or emails — streamed live from Groq."
        icon={<PenTool className="w-5 h-5" />}
      />

      <Tabs
        color="violet"
        value={contentType}
        onChange={(t) => setContentType(t)}
        options={(Object.keys(TYPE_CONFIG) as ContentType[]).map((t) => ({ value: t, label: TYPE_CONFIG[t].label }))}
      />

      <div className="mb-4">
        <Label>Topic / brief</Label>
        <Textarea
          rows={4}
          placeholder={TYPE_CONFIG[contentType].placeholder}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={streaming}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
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
          <Label>Length (optional)</Label>
          <Input
            placeholder="e.g. short, 300 words, 3 paragraphs"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            disabled={streaming}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
        <div>
          <Label>Audience (optional)</Label>
          <Input
            placeholder="e.g. enterprise CTOs, college students"
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            disabled={streaming}
          />
        </div>
        <div>
          <Label>Keywords / points to include (optional)</Label>
          <Input
            placeholder="comma-separated"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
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
          <Button color="violet" onClick={run} disabled={!topic.trim()}>
            <Sparkles className="w-3.5 h-3.5" />
            Generate
          </Button>
        )}
      </div>

      <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

      <OutputPanel content={output} streaming={streaming} />
    </main>
  );
}
