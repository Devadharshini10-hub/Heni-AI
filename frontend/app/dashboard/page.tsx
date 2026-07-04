'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  MessageSquare,
  Code2,
  BookOpen,
  PenTool,
  Mail,
  Users,
  CalendarDays,
  GraduationCap,
  Wallet,
  Presentation,
} from 'lucide-react';
import { getCurrentUser } from '../../lib/api';
import FeatureCard, { GlowColor } from '../../components/FeatureCard';
import SearchFilterBar from '../../components/SearchFilterBar';

type Module = {
  href: string;
  title: string;
  desc: string;
  status: 'working' | 'not-built';
  color: GlowColor;
  icon: React.ReactNode;
};

const MODULES: Module[] = [
  {
    href: '/chat',
    title: 'AI Chat',
    desc: 'Streams real responses from Groq via FastAPI.',
    status: 'working',
    color: 'violet',
    icon: <MessageSquare className="w-5 h-5" />,
  },
  {
    href: '/devhub',
    title: 'Developer Hub',
    desc: 'Generate, fix, or review code — streamed live from Groq.',
    status: 'working',
    color: 'mint',
    icon: <Code2 className="w-5 h-5" />,
  },
  {
    href: '/knowledge',
    title: 'Knowledge Hub',
    desc: 'Upload a PDF, retrieve relevant chunks via FAISS, get a Groq-grounded answer.',
    status: 'working',
    color: 'fuchsia',
    icon: <BookOpen className="w-5 h-5" />,
  },
  {
    href: '/writer',
    title: 'Content Studio',
    desc: 'Generate blog posts, social posts, or emails — streamed live from Groq.',
    status: 'working',
    color: 'violet',
    icon: <PenTool className="w-5 h-5" />,
  },
  {
    href: '/email',
    title: 'Smart Email Center',
    desc: 'Draft new emails or get reply suggestions — streamed live from Groq.',
    status: 'working',
    color: 'gold',
    icon: <Mail className="w-5 h-5" />,
  },
  {
    href: '/crm',
    title: 'CRM & Sales Hub',
    desc: 'Track leads through a pipeline: new → contacted → won/lost.',
    status: 'working',
    color: 'fuchsia',
    icon: <Users className="w-5 h-5" />,
  },
  {
    href: '/calendar',
    title: 'Calendar & Meetings',
    desc: 'Schedule events, capture meeting notes, summarize with AI.',
    status: 'working',
    color: 'mint',
    icon: <CalendarDays className="w-5 h-5" />,
  },
  {
    href: '/learning',
    title: 'Learning Hub',
    desc: 'Save notes, generate quizzes and flashcards from them with AI.',
    status: 'working',
    color: 'violet',
    icon: <GraduationCap className="w-5 h-5" />,
  },
  {
    href: '/finance',
    title: 'Finance Hub',
    desc: 'Track expenses, set budgets, get AI-generated spending insights.',
    status: 'working',
    color: 'gold',
    icon: <Wallet className="w-5 h-5" />,
  },
  {
    href: '/presentation',
    title: 'Presentation Studio',
    desc: 'Generate a slide-by-slide outline with speaker notes from Groq.',
    status: 'working',
    color: 'flare',
    icon: <Presentation className="w-5 h-5" />,
  },
];

export default function Dashboard() {
  const router = useRouter();
  const [userName, setUserName] = useState('');
  const [checking, setChecking] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('HeniAI_token');
    if (!token) {
      router.push('/');
      return;
    }
    getCurrentUser(token)
      .then((user) => setUserName(user.name))
      .catch(() => {
        localStorage.removeItem('HeniAI_token');
        router.push('/');
      })
      .finally(() => setChecking(false));
  }, [router]);

  function logout() {
    localStorage.removeItem('HeniAI_token');
    router.push('/');
  }

  const filtered = useMemo(() => {
    return MODULES.filter((m) => {
      const matchesQuery =
        !query.trim() ||
        m.title.toLowerCase().includes(query.toLowerCase()) ||
        m.desc.toLowerCase().includes(query.toLowerCase());
      return matchesQuery;
    });
  }, [query]);

  if (checking) return null;

  const workingCount = MODULES.filter((m) => m.status === 'working').length;

  return (
    <main className="min-h-screen px-6 py-10 max-w-5xl mx-auto relative">
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex justify-between items-start mb-8"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-signature-gradient mb-1">
            HeniAI Workspace
          </p>
          <h1 className="font-display font-extrabold text-3xl text-white">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {workingCount} of {MODULES.length} modules live and ready to use.
          </p>
        </div>
        <button
          onClick={logout}
          className="text-sm text-slate-400 hover:text-white transition-colors glass rounded-lg px-3 py-1.5"
        >
          Log out
        </button>
      </motion.div>

      <SearchFilterBar query={query} onQueryChange={setQuery} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m, i) => (
          <FeatureCard
            key={m.title}
            href={m.href}
            title={m.title}
            description={m.desc}
            status={m.status}
            color={m.color}
            icon={m.icon}
            index={i}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-slate-500 mt-12 text-sm">No hubs match your search.</p>
      )}
    </main>
  );
}
