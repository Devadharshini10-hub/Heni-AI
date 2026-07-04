'use client';

import { motion } from 'framer-motion';
import { Search } from 'lucide-react';

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (q: string) => void;
}

export default function SearchFilterBar({ query, onQueryChange }: SearchFilterBarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-8"
    >
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search hubs..."
          className="w-full glass rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-violet-glow/50 focus:shadow-glow-violet transition-shadow"
        />
      </div>
    </motion.div>
  );
}
