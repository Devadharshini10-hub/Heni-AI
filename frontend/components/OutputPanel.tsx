'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function OutputPanel({
  content,
  streaming,
  mono = false,
}: {
  content: string;
  streaming: boolean;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  if (!content && !streaming) return null;

  function copy() {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="relative glass rounded-2xl p-5 border-gradient-glow">
      {content && !streaming && (
        <button
          onClick={copy}
          className="absolute top-3 right-3 flex items-center gap-1.5 text-xs text-slate-400 hover:text-white glass rounded-lg px-2.5 py-1.5 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-mint-glow" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      )}
      <div
        className={`text-sm whitespace-pre-wrap overflow-x-auto pr-16 ${
          mono ? 'font-mono text-fuchsia-glow' : 'text-slate-200 leading-relaxed'
        }`}
      >
        {content || (
          <span className="inline-flex gap-1 text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
          </span>
        )}
      </div>
    </div>
  );
}
