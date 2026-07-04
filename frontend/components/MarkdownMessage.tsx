'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Check, Copy } from 'lucide-react';

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="relative my-2.5 rounded-lg overflow-hidden border border-graphite-700">
      <div className="flex items-center justify-between px-3 py-1.5 bg-graphite-850 border-b border-graphite-700">
        <span className="text-[11px] text-graphite-400 font-mono">{language || 'text'}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1 text-[11px] text-graphite-400 hover:text-graphite-100 transition-colors"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: '12px 14px',
          background: '#1a1c20',
          fontSize: '12.5px',
          lineHeight: 1.6,
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="text-sm leading-relaxed text-graphite-100 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:my-2 [&_ol]:my-2 [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:mb-1 [&_ul]:list-disc [&_ol]:list-decimal [&_a]:text-clay [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-graphite-100 [&_blockquote]:border-l-2 [&_blockquote]:border-graphite-600 [&_blockquote]:pl-3 [&_blockquote]:text-graphite-300 [&_blockquote]:my-2 [&_table]:my-2 [&_table]:text-xs [&_th]:border [&_th]:border-graphite-700 [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:border-graphite-700 [&_td]:px-2 [&_td]:py-1">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const isBlock = Boolean(match);
            if (!isBlock) {
              return (
                <code className="bg-graphite-700 text-clay-bright px-1.5 py-0.5 rounded text-[12.5px] font-mono" {...props}>
                  {children}
                </code>
              );
            }
            return <CodeBlock language={match![1]} code={String(children).replace(/\n$/, '')} />;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
