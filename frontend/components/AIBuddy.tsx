'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { X, Send, Sparkles } from 'lucide-react';
import { streamChat } from '../lib/api';
import { MODULE_GUIDE } from '../lib/guideKnowledge';
import MarkdownMessage from './MarkdownMessage';

type ChatMsg = { role: 'user' | 'assistant'; content: string };

export default function AIBuddy() {
  const pathname = usePathname();
  const [authed, setAuthed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [open, setOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [streaming, setStreaming] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAuthed(!!localStorage.getItem('HeniAI_token'));
  }, [pathname]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  if (!authed) return null;

  function send() {
    const text = input.trim();
    if (!text || streaming) return;

    const nextMessages: ChatMsg[] = [...messages, { role: 'user', content: text }];
    setMessages([...nextMessages, { role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);
    setThinking(true);

    const streamPayload = [{ role: 'system', content: MODULE_GUIDE }, ...nextMessages];

    controllerRef.current = streamChat(
      streamPayload as any,
      (chunk) => {
        setThinking(false);
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: 'assistant',
            content: updated[updated.length - 1].content + chunk,
          };
          return updated;
        });
      },
      (err) => {
        setThinking(false);
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: `⚠️ ${err}` };
          return updated;
        });
        setStreaming(false);
      },
      () => {
        setThinking(false);
        setStreaming(false);
      }
    );
  }

  return (
    <>
      {/* Floating mascot button */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        <AnimatePresence>
          {hovered && !open && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="glass-strong rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[220px] shadow-glow-soft"
            >
              <p className="text-sm text-white font-medium">Hey Deva! Need a hand with any module? 👋</p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onClick={() => setOpen((v) => !v)}
          animate={{ y: open ? 0 : [0, -8, 0] }}
          transition={open ? { duration: 0.2 } : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          whileTap={{ scale: 0.9 }}
          className="relative w-16 h-16 rounded-full glass-strong shadow-glow-soft flex items-center justify-center"
          aria-label="Open AI Buddy chat"
        >
          {/* Robot head */}
          <div className="relative w-9 h-7 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 border border-white/10 flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,255,255,0.5)] origin-center animate-blink" />
            <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,255,255,0.5)] origin-center animate-blink" />
            {/* antenna */}
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-0.5 h-2 bg-slate-500" />
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-slate-400 shadow-[0_0_4px_1px_rgba(255,255,255,0.3)]" />
          </div>
        </motion.button>
      </div>

      {/* Chat drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-24 right-6 z-40 w-[340px] sm:w-[380px] h-[480px] glass-strong rounded-2xl shadow-glow-soft flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-white" />
                <p className="font-display font-bold text-sm text-white">Tech Buddy</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {messages.length === 0 && (
                <p className="text-sm text-slate-500 text-center mt-8">
                  Ask me what a module does, how to use it, or anything else — I can guide you around HeniAI Workspace.
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-xl px-3 py-2 max-w-[85%] ${
                    m.role === 'user'
                      ? 'bg-white/15 text-white ml-auto text-sm whitespace-pre-wrap'
                      : 'bg-white/5 text-slate-200'
                  }`}
                >
                  {m.content ? (
                    m.role === 'user' ? (
                      m.content
                    ) : (
                      <MarkdownMessage content={m.content} />
                    )
                  ) : thinking && i === messages.length - 1 ? (
                    '···'
                  ) : (
                    ''
                  )}
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-white/5 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder="Type a message..."
                disabled={streaming}
                className="flex-1 bg-white/5 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-1 focus:ring-white/30 disabled:opacity-60"
              />
              <button
                onClick={send}
                disabled={streaming || !input.trim()}
                className="bg-white/15 text-white rounded-lg px-3 flex items-center justify-center disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
