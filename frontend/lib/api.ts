const NODE_API = process.env.NEXT_PUBLIC_NODE_API_URL || 'http://localhost:5000';
const PY_API = process.env.NEXT_PUBLIC_PY_API_URL || 'http://localhost:8000';

export async function registerUser(name: string, email: string, password: string) {
  const res = await fetch(`${NODE_API}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data; // { token, user }
}

export async function loginUser(email: string, password: string) {
  const res = await fetch(`${NODE_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data; // { token, user }
}

export async function getCurrentUser(token: string) {
  const res = await fetch(`${NODE_API}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch user');
  return data.user;
}

export async function uploadDocument(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${PY_API}/api/knowledge/upload`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Upload failed');
  return data; // { doc_id, filename, chunk_count }
}

export async function listDocuments() {
  const res = await fetch(`${PY_API}/api/knowledge/documents`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to list documents');
  return data.documents as { doc_id: string; filename: string; chunk_count: number }[];
}

export async function deleteDocument(docId: string) {
  const res = await fetch(`${PY_API}/api/knowledge/documents/${docId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to delete document');
  return data;
}

export async function askDocument(docId: string, filename: string, question: string) {
  const res = await fetch(`${NODE_API}/api/knowledge/ask`, {
    method: 'POST',
    headers: authHeaders(getToken()),
    body: JSON.stringify({ docId, filename, question }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to get answer');
  return data as { answer: string; sourcesUsed: number };
}

export type KnowledgeHistoryEntry = {
  _id: string;
  docId: string;
  filename: string;
  question: string;
  answer: string;
  sourcesUsed: number;
  createdAt: string;
};

export async function fetchKnowledgeHistory(docId?: string) {
  const qs = docId ? `?docId=${encodeURIComponent(docId)}` : '';
  const res = await fetch(`${NODE_API}/api/knowledge/history${qs}`, { headers: authHeaders(getToken()) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch history');
  return data.history as KnowledgeHistoryEntry[];
}

export async function deleteKnowledgeHistoryEntry(id: string) {
  const res = await fetch(`${NODE_API}/api/knowledge/history/${id}`, {
    method: 'DELETE',
    headers: authHeaders(getToken()),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete history entry');
  return data;
}

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  attachedDocId?: string | null;
  attachedFilename?: string | null;
  createdAt?: string;
};

export type Conversation = {
  _id: string;
  title: string;
  pinned: boolean;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
};

export type ConversationSummary = {
  _id: string;
  title: string;
  pinned: boolean;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
};

export async function listConversations() {
  const res = await fetch(`${NODE_API}/api/chat/conversations`, { headers: authHeaders(getToken()) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch conversations');
  return data.conversations as ConversationSummary[];
}

export async function createConversation() {
  const res = await fetch(`${NODE_API}/api/chat/conversations`, {
    method: 'POST',
    headers: authHeaders(getToken()),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create conversation');
  return data.conversation as Conversation;
}

export async function getConversation(id: string) {
  const res = await fetch(`${NODE_API}/api/chat/conversations/${id}`, { headers: authHeaders(getToken()) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch conversation');
  return data.conversation as Conversation;
}

export async function appendMessages(id: string, messages: ChatMessage[]) {
  const res = await fetch(`${NODE_API}/api/chat/conversations/${id}/messages`, {
    method: 'POST',
    headers: authHeaders(getToken()),
    body: JSON.stringify({ messages }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to save messages');
  return data.conversation as Conversation;
}

export async function updateConversation(id: string, updates: { title?: string; pinned?: boolean }) {
  const res = await fetch(`${NODE_API}/api/chat/conversations/${id}`, {
    method: 'PATCH',
    headers: authHeaders(getToken()),
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update conversation');
  return data.conversation as Conversation;
}

export async function deleteConversation(id: string) {
  const res = await fetch(`${NODE_API}/api/chat/conversations/${id}`, {
    method: 'DELETE',
    headers: authHeaders(getToken()),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete conversation');
  return data;
}

function parseSSEStream(
  fetchPromise: Promise<Response>,
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  fetchPromise
    .then(async (res) => {
      if (!res.body) {
        onError('No response stream from server');
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6);

          if (payload === '[DONE]') {
            onDone();
            return;
          }

          // Errors are sent as JSON; plain text chunks are sent as-is
          if (payload.startsWith('{') && payload.includes('"error"')) {
            try {
              const parsed = JSON.parse(payload);
              onError(parsed.error);
              return;
            } catch {
              onChunk(payload);
            }
          } else {
            onChunk(payload);
          }
        }
      }
      onDone();
    })
    .catch((err) => {
      if (err.name !== 'AbortError') onError(err.message);
    });
}

export function streamChat(
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  const controller = new AbortController();

  const fetchPromise = fetch(`${PY_API}/api/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal: controller.signal,
  });

  parseSSEStream(fetchPromise, onChunk, onError, onDone);
  return controller;
}

export function streamDevHub(
  mode: 'generate' | 'fix' | 'review',
  input: string,
  language: string,
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  const controller = new AbortController();

  const fetchPromise = fetch(`${PY_API}/api/devhub/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, input, language: language || null }),
    signal: controller.signal,
  });

  parseSSEStream(fetchPromise, onChunk, onError, onDone);
  return controller;
}

export function streamWriter(
  contentType: 'blog_post' | 'social_post' | 'email',
  topic: string,
  options: { tone?: string; length?: string; audience?: string; keywords?: string },
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  const controller = new AbortController();

  const fetchPromise = fetch(`${PY_API}/api/writer/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content_type: contentType,
      topic,
      tone: options.tone || null,
      length: options.length || null,
      audience: options.audience || null,
      keywords: options.keywords || null,
    }),
    signal: controller.signal,
  });

  parseSSEStream(fetchPromise, onChunk, onError, onDone);
  return controller;
}

export function streamEmail(
  mode: 'draft' | 'reply',
  content: string,
  options: { tone?: string; instructions?: string },
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  const controller = new AbortController();

  const fetchPromise = fetch(`${PY_API}/api/email/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode,
      content,
      tone: options.tone || null,
      instructions: options.instructions || null,
    }),
    signal: controller.signal,
  });

  parseSSEStream(fetchPromise, onChunk, onError, onDone);
  return controller;
}

export function streamPresentation(
  topic: string,
  options: { numSlides?: number; audience?: string; tone?: string },
  onChunk: (text: string) => void,
  onError: (msg: string) => void,
  onDone: () => void
) {
  const controller = new AbortController();

  const fetchPromise = fetch(`${PY_API}/api/presentation/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic,
      num_slides: options.numSlides || null,
      audience: options.audience || null,
      tone: options.tone || null,
    }),
    signal: controller.signal,
  });

  parseSSEStream(fetchPromise, onChunk, onError, onDone);
  return controller;
}

// ---- Authenticated request helper (Node API) ----

function authHeaders(token: string) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

async function handleJson(res: Response) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function getToken() {
  const token = localStorage.getItem('HeniAI_token');
  if (!token) throw new Error('Not authenticated');
  return token;
}

// ---- CRM ----

export async function listLeads(params: { status?: string; q?: string } = {}) {
  const token = getToken();
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${NODE_API}/api/crm/leads${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  });
  return (await handleJson(res)).leads;
}

export async function getCrmStats() {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/crm/stats`, { headers: authHeaders(token) });
  return handleJson(res);
}

export async function createLead(lead: Record<string, unknown>) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/crm/leads`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(lead),
  });
  return (await handleJson(res)).lead;
}

export async function updateLead(id: string, updates: Record<string, unknown>) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/crm/leads/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  return (await handleJson(res)).lead;
}

export async function addLeadNote(id: string, text: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/crm/leads/${id}/notes`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ text }),
  });
  return (await handleJson(res)).lead;
}

export async function deleteLead(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/crm/leads/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}

// ---- Calendar ----

export async function listEvents(params: { from?: string; to?: string } = {}) {
  const token = getToken();
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${NODE_API}/api/calendar/events${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  });
  return (await handleJson(res)).events;
}

export async function createEvent(event: Record<string, unknown>) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/calendar/events`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(event),
  });
  return (await handleJson(res)).event;
}

export async function updateEvent(id: string, updates: Record<string, unknown>) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/calendar/events/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(updates),
  });
  return (await handleJson(res)).event;
}

export async function summarizeEventNotes(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/calendar/events/${id}/summarize-notes`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  return (await handleJson(res)).event;
}

export async function deleteEvent(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/calendar/events/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}

// ---- Finance ----

export async function listExpenses(params: { month?: string; category?: string } = {}) {
  const token = getToken();
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  const res = await fetch(`${NODE_API}/api/finance/expenses${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  });
  return (await handleJson(res)).expenses;
}

export async function createExpense(expense: Record<string, unknown>) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/finance/expenses`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(expense),
  });
  return (await handleJson(res)).expense;
}

export async function deleteExpense(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/finance/expenses/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}

export async function listBudgets() {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/finance/budgets`, { headers: authHeaders(token) });
  return (await handleJson(res)).budgets;
}

export async function setBudget(category: string, monthlyLimit: number) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/finance/budgets/${category}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ monthlyLimit }),
  });
  return (await handleJson(res)).budget;
}

export async function getFinanceSummary(month?: string) {
  const token = getToken();
  const qs = month ? `?month=${month}` : '';
  const res = await fetch(`${NODE_API}/api/finance/summary${qs}`, { headers: authHeaders(token) });
  return handleJson(res);
}

export async function getFinanceInsights(month?: string) {
  const token = getToken();
  const qs = month ? `?month=${month}` : '';
  const res = await fetch(`${NODE_API}/api/finance/insights${qs}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  return (await handleJson(res)).insights;
}

// ---- Learning Hub ----

export async function listNotes() {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/notes`, { headers: authHeaders(token) });
  return (await handleJson(res)).notes;
}

export async function createNote(title: string, content: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/notes`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ title, content }),
  });
  return (await handleJson(res)).note;
}

export async function deleteNote(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/notes/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}

export async function generateQuiz(params: { noteId?: string; notes?: string; title?: string; numQuestions?: number }) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/quizzes/generate`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(params),
  });
  return (await handleJson(res)).quiz;
}

export async function listQuizzes() {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/quizzes`, { headers: authHeaders(token) });
  return (await handleJson(res)).quizzes;
}

export async function getQuiz(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/quizzes/${id}`, { headers: authHeaders(token) });
  return (await handleJson(res)).quiz;
}

export async function submitQuizAttempt(id: string, answers: number[]) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/quizzes/${id}/attempts`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ answers }),
  });
  return handleJson(res);
}

export async function deleteQuiz(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/quizzes/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}

export async function generateFlashcards(params: { noteId?: string; notes?: string; title?: string; numCards?: number }) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/flashcards/generate`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(params),
  });
  return (await handleJson(res)).flashcardSet;
}

export async function listFlashcardSets() {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/flashcards`, { headers: authHeaders(token) });
  return (await handleJson(res)).flashcardSets;
}

export async function deleteFlashcardSet(id: string) {
  const token = getToken();
  const res = await fetch(`${NODE_API}/api/learning/flashcards/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return handleJson(res);
}
