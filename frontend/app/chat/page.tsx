'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Send,
  Square,
  Sparkles,
  User,
  Plus,
  Pin,
  PinOff,
  Pencil,
  Trash2,
  Paperclip,
  X,
  FileText,
  ArrowLeft,
  Menu,
} from 'lucide-react';
import {
  streamChat,
  listConversations,
  createConversation,
  getConversation,
  appendMessages,
  updateConversation,
  deleteConversation,
  uploadDocument,
  ConversationSummary,
  ChatMessage,
} from '../../lib/api';
import MarkdownMessage from '../../components/MarkdownMessage';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import ErrorBanner from '../../components/ErrorBanner';
import { MODULE_GUIDE } from '../../lib/guideKnowledge';

const SUGGESTIONS = [
  'What can this app do?',
  'Help me plan my day',
  'Debug a piece of code',
  'Brainstorm project ideas',
];

export default function ChatPage() {
  const router = useRouter();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [attachedDoc, setAttachedDoc] = useState<{ docId: string; filename: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const [renameTarget, setRenameTarget] = useState<ConversationSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ConversationSummary | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('HeniAI_token')) {
      router.push('/');
      return;
    }
    refreshList();
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function refreshList() {
    try {
      const list = await listConversations();
      setConversations(list);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingList(false);
    }
  }

  async function openConversation(id: string) {
    setSidebarOpen(false);
    setErrorMsg('');
    setAttachedDoc(null);
    try {
      const convo = await getConversation(id);
      setActiveId(convo._id);
      setMessages(convo.messages);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  function startNewChat() {
    setSidebarOpen(false);
    setActiveId(null);
    setMessages([]);
    setErrorMsg('');
    setAttachedDoc(null);
    setInput('');
  }

  function autosize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Only PDF files are supported for attachments right now.');
      return;
    }
    setUploading(true);
    setErrorMsg('');
    try {
      const result = await uploadDocument(file);
      setAttachedDoc({ docId: result.doc_id, filename: result.filename });
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function send(textOverride?: string) {
    const text = textOverride ?? input;
    if (!text.trim() || streaming) return;

    // Ensure there's a conversation to save into before streaming starts.
    let conversationId = activeId;
    if (!conversationId) {
      try {
        const convo = await createConversation();
        conversationId = convo._id;
        setActiveId(convo._id);
      } catch (err: any) {
        setErrorMsg(err.message);
        return;
      }
    }

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      attachedDocId: attachedDoc?.docId || null,
      attachedFilename: attachedDoc?.filename || null,
    };
    const history = [...messages, userMsg];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);
    setErrorMsg('');
    const docForThisMessage = attachedDoc;
    setAttachedDoc(null);
    requestAnimationFrame(autosize);

    // Always ground the assistant in module knowledge so it can explain
    // HeniAI Workspace's features and guide users around the app. If a doc
    // is attached, layer on a second system message for that context too.
    const systemMessages = [{ role: 'system', content: MODULE_GUIDE }];
    if (docForThisMessage) {
      systemMessages.push({
        role: 'system',
        content: `The user has attached a file named "${docForThisMessage.filename}". Reference it naturally if relevant to their question.`,
      });
    }
    const streamPayload = [...systemMessages, ...history];

    controllerRef.current = streamChat(
      streamPayload as any,
      (chunk) => {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          const updatedLast = { ...last, content: last.content + chunk };
          return [...prev.slice(0, -1), updatedLast];
        });
      },
      (err) => {
        setErrorMsg(err);
        setStreaming(false);
      },
      async () => {
        setStreaming(false);
        // Persist the completed pair once streaming is done.
        setMessages((current) => {
          const lastTwo = current.slice(-2);
          if (conversationId) {
            appendMessages(conversationId, lastTwo as ChatMessage[])
              .then(() => refreshList())
              .catch((e) => setErrorMsg(e.message));
          }
          return current;
        });
      }
    );
  }

  function stop() {
    controllerRef.current?.abort();
    setStreaming(false);
  }

  function openRename(c: ConversationSummary) {
    setRenameTarget(c);
    setRenameValue(c.title);
  }

  async function confirmRename() {
    if (!renameTarget || !renameValue.trim()) return;
    try {
      await updateConversation(renameTarget._id, { title: renameValue.trim() });
      setRenameTarget(null);
      refreshList();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  async function togglePin(c: ConversationSummary) {
    try {
      await updateConversation(c._id, { pinned: !c.pinned });
      refreshList();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteConversation(deleteTarget._id);
      if (activeId === deleteTarget._id) startNewChat();
      setDeleteTarget(null);
      refreshList();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  return (
    <div className="slate-page flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 w-64 slate-surface border-r border-graphite-700 flex flex-col z-40 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-3 border-b border-graphite-700">
          <a
            href="/dashboard"
            className="flex items-center gap-1.5 text-xs text-graphite-400 hover:text-graphite-100 transition-colors mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </a>
          <button
            onClick={startNewChat}
            className="w-full flex items-center gap-2 rounded-lg border border-graphite-600 hover:border-graphite-500 bg-graphite-850 hover:bg-graphite-800 px-3 py-2 text-sm text-graphite-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slate-scroll px-2 py-2">
          {loadingList ? (
            <p className="text-xs text-graphite-400 px-2 py-3">Loading conversations…</p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-graphite-400 px-2 py-3">No conversations yet. Start one above.</p>
          ) : (
            <div className="space-y-0.5">
              {conversations.map((c) => (
                <div
                  key={c._id}
                  className={`group flex items-center gap-1.5 rounded-md px-2 py-2 cursor-pointer transition-colors ${
                    activeId === c._id ? 'bg-graphite-800' : 'hover:bg-graphite-850'
                  }`}
                  onClick={() => openConversation(c._id)}
                >
                  {c.pinned && <Pin className="w-3 h-3 text-clay shrink-0" />}
                  <span className="flex-1 text-[13px] text-graphite-100 truncate">{c.title}</span>
                  <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePin(c);
                      }}
                      className="text-graphite-400 hover:text-graphite-100 p-0.5"
                      title={c.pinned ? 'Unpin' : 'Pin'}
                    >
                      {c.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openRename(c);
                      }}
                      className="text-graphite-400 hover:text-graphite-100 p-0.5"
                      title="Rename"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(c);
                      }}
                      className="text-graphite-400 hover:text-red-400 p-0.5"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main column */}
      <main className="flex-1 flex flex-col h-screen min-w-0">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-graphite-700 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="text-graphite-300">
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium text-graphite-100">AI Chat</span>
        </div>

        <div className="flex-1 overflow-y-auto slate-scroll px-4 lg:px-8 py-6">
          <div className="max-w-2xl mx-auto">
            {messages.length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-xl slate-surface-raised flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5 text-clay" />
                </div>
                <h2 className="text-lg font-medium text-graphite-100 mb-1.5">What's on your mind?</h2>
                <p className="text-sm text-graphite-400 mb-6 max-w-sm">
                  Ask anything, or ask what a module does — I can guide you around the app too.
                </p>
                <div className="flex flex-wrap gap-2 justify-center max-w-md">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="text-xs slate-surface rounded-full px-3.5 py-2 text-graphite-300 hover:text-graphite-100 hover:border-graphite-500 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {messages.map((m, i) => {
                  const isUser = m.role === 'user';
                  const isLastStreaming = streaming && i === messages.length - 1;
                  return (
                    <div key={i} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isUser ? 'bg-graphite-700 text-graphite-200' : 'bg-clay/15 text-clay'
                        }`}
                      >
                        {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        {m.attachedFilename && (
                          <div className={`mb-1.5 inline-flex items-center gap-1.5 text-[11px] text-graphite-400 ${isUser ? 'justify-end w-full' : ''}`}>
                            <FileText className="w-3 h-3" />
                            {m.attachedFilename}
                          </div>
                        )}
                        <div
                          className={`rounded-xl px-4 py-3 max-w-[85%] ${
                            isUser
                              ? 'bg-graphite-800 text-graphite-100 ml-auto'
                              : 'slate-surface-raised'
                          }`}
                        >
                          {m.content ? (
                            isUser ? (
                              <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.content}</p>
                            ) : (
                              <MarkdownMessage content={m.content} />
                            )
                          ) : isLastStreaming ? (
                            <span className="inline-flex gap-1 text-graphite-400 py-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </div>

        <div className="px-4 lg:px-8 pb-5">
          <div className="max-w-2xl mx-auto">
            <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

            {attachedDoc && (
              <div className="flex items-center gap-2 mb-2 text-xs slate-surface-sunken rounded-lg px-3 py-2 w-fit">
                <FileText className="w-3.5 h-3.5 text-clay" />
                <span className="text-graphite-200">{attachedDoc.filename}</span>
                <button onClick={() => setAttachedDoc(null)} className="text-graphite-400 hover:text-graphite-100">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="slate-surface rounded-xl p-2 flex items-end gap-1.5">
              <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileSelect} />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || streaming}
                className="p-2.5 rounded-lg text-graphite-400 hover:text-graphite-100 hover:bg-graphite-800 transition-colors disabled:opacity-40"
                title="Attach a PDF"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <textarea
                ref={textareaRef}
                className="flex-1 bg-transparent resize-none outline-none text-graphite-100 placeholder:text-graphite-400 text-sm px-1.5 py-2 max-h-40"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  autosize();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={uploading ? 'Uploading file…' : 'Message AI Chat…'}
                rows={1}
                disabled={streaming}
              />
              {streaming ? (
                <Button variant="danger" size="sm" onClick={stop} className="rounded-lg mb-0.5">
                  <Square className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <button
                  onClick={() => send()}
                  disabled={!input.trim() || uploading}
                  className="p-2.5 rounded-lg bg-clay text-graphite-950 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-clay-bright transition-colors mb-0.5"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-[11px] text-graphite-400 text-center mt-2">
              Press Enter to send · Shift+Enter for a new line
            </p>
          </div>
        </div>
      </main>

      {/* Rename modal */}
      <Modal open={!!renameTarget} onClose={() => setRenameTarget(null)} title="Rename conversation" flat>
        <input
          autoFocus
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirmRename()}
          className="w-full slate-surface-sunken rounded-lg px-3 py-2 text-sm text-graphite-100 outline-none mb-4"
          maxLength={60}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" color="clay" onClick={() => setRenameTarget(null)}>
            Cancel
          </Button>
          <Button size="sm" onClick={confirmRename} color="clay">
            Save
          </Button>
        </div>
      </Modal>

      {/* Delete confirm modal */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete conversation" flat>
        <p className="text-sm text-graphite-300 mb-4">
          This permanently deletes "{deleteTarget?.title}". This can't be undone.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" color="clay" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
