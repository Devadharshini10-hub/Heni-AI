'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, UploadCloud, Trash2, FileText, Send, ArrowLeft } from 'lucide-react';
import {
  uploadDocument,
  listDocuments,
  deleteDocument,
  askDocument,
  fetchKnowledgeHistory,
  deleteKnowledgeHistoryEntry,
  KnowledgeHistoryEntry,
} from '../../lib/api';
import ErrorBanner from '../../components/ErrorBanner';
import Button from '../../components/Button';

type DocMeta = { doc_id: string; filename: string; chunk_count: number };

export default function KnowledgePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [docs, setDocs] = useState<DocMeta[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<KnowledgeHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('HeniAI_token')) {
      router.push('/');
      return;
    }
    refreshDocs();
  }, [router]);

  useEffect(() => {
    if (selectedDocId) refreshHistory(selectedDocId);
    else setHistory([]);
  }, [selectedDocId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  async function refreshDocs() {
    try {
      const list = await listDocuments();
      setDocs(list);
      if (list.length > 0 && !selectedDocId) setSelectedDocId(list[0].doc_id);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  async function refreshHistory(docId: string) {
    setLoadingHistory(true);
    try {
      const h = await fetchKnowledgeHistory(docId);
      setHistory(h);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const result = await uploadDocument(file);
      await refreshDocs();
      setSelectedDocId(result.doc_id);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDelete(docId: string) {
    try {
      await deleteDocument(docId);
      if (selectedDocId === docId) setSelectedDocId('');
      await refreshDocs();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  async function handleAsk() {
    if (!question.trim() || !selectedDocId || asking) return;
    const doc = docs.find((d) => d.doc_id === selectedDocId);
    setAsking(true);
    setErrorMsg('');
    const q = question;
    setQuestion('');
    try {
      const result = await askDocument(selectedDocId, doc?.filename || 'document', q);
      setHistory((prev) => [
        ...prev,
        {
          _id: `temp-${Date.now()}`,
          docId: selectedDocId,
          filename: doc?.filename || 'document',
          question: q,
          answer: result.answer,
          sourcesUsed: result.sourcesUsed,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setAsking(false);
    }
  }

  async function handleDeleteHistoryEntry(id: string) {
    if (id.startsWith('temp-')) {
      setHistory((prev) => prev.filter((h) => h._id !== id));
      return;
    }
    try {
      await deleteKnowledgeHistoryEntry(id);
      setHistory((prev) => prev.filter((h) => h._id !== id));
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  }

  return (
    <div className="slate-page min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-6">
        <a
          href="/dashboard"
          className="flex items-center gap-1.5 text-xs text-graphite-400 hover:text-graphite-100 transition-colors mb-4 w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Dashboard
        </a>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl slate-surface-raised flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-clay" />
          </div>
          <div>
            <h1 className="text-lg font-medium text-graphite-100">Knowledge Hub</h1>
            <p className="text-sm text-graphite-400">Upload a PDF, then ask questions grounded in its content.</p>
          </div>
        </div>

        <div className="slate-surface rounded-xl p-5 mb-5">
          <p className="text-sm font-medium text-graphite-200 mb-3">Upload a document</p>
          <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-graphite-600 rounded-lg py-8 cursor-pointer hover:border-clay/50 hover:bg-clay/[0.03] transition-colors">
            <UploadCloud className="w-6 h-6 text-clay" />
            <span className="text-sm text-graphite-400">
              {uploading ? 'Indexing document (OCR runs automatically on scanned pages)…' : 'Click to upload a PDF'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {docs.length > 0 && (
          <div className="slate-surface rounded-xl p-5 mb-5">
            <p className="text-sm font-medium text-graphite-200 mb-3">Indexed documents</p>
            <div className="space-y-2">
              {docs.map((d) => (
                <div
                  key={d.doc_id}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedDocId === d.doc_id
                      ? 'border-clay/50 bg-clay/[0.06]'
                      : 'border-graphite-700 hover:border-graphite-500'
                  }`}
                  onClick={() => setSelectedDocId(d.doc_id)}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-graphite-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-graphite-100 truncate">{d.filename}</p>
                      <p className="text-xs text-graphite-400">{d.chunk_count} chunks</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(d.doc_id);
                    }}
                    className="text-graphite-400 hover:text-red-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <ErrorBanner message={errorMsg} onDismiss={() => setErrorMsg('')} />

        <div className="space-y-4 mb-4">
          {loadingHistory ? (
            <p className="text-xs text-graphite-400 text-center py-4">Loading history…</p>
          ) : (
            history.map((qa) => (
              <div key={qa._id} className="space-y-2 group">
                <div className="bg-graphite-800 text-graphite-100 rounded-xl px-4 py-2.5 max-w-[85%] ml-auto">
                  <p className="text-sm">{qa.question}</p>
                </div>
                <div className="slate-surface-raised rounded-xl p-4 max-w-[85%] relative">
                  <p className="text-sm text-graphite-100 whitespace-pre-wrap leading-relaxed">{qa.answer}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <p className="text-xs text-graphite-400">
                      {qa.sourcesUsed > 0 ? `Grounded in ${qa.sourcesUsed} retrieved chunk(s)` : 'No matching content found'}
                    </p>
                    <button
                      onClick={() => handleDeleteHistoryEntry(qa._id)}
                      className="opacity-0 group-hover:opacity-100 text-graphite-400 hover:text-red-400 transition-opacity"
                      title="Delete this entry"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
            placeholder={selectedDocId ? 'Ask something about this document…' : 'Upload and select a document first'}
            disabled={!selectedDocId || asking}
            className="flex-1 slate-surface rounded-lg px-3.5 py-2.5 text-sm text-graphite-100 placeholder:text-graphite-400 outline-none focus:border-graphite-500 disabled:opacity-50"
          />
          <Button onClick={handleAsk} disabled={!selectedDocId || asking} color="clay">
            <Send className="w-3.5 h-3.5" />
            {asking ? 'Thinking…' : 'Ask'}
          </Button>
        </div>
      </div>
    </div>
  );
}
