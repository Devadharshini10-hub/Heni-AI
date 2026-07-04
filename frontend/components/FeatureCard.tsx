'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export type GlowColor = 'violet' | 'fuchsia' | 'flare' | 'gold' | 'mint';

const COLOR_MAP: Record<
  GlowColor,
  { text: string; pillBg: string; pillText: string; shadow: string; ring: string; rgb: string }
> = {
  violet: {
    text: 'text-violet-glow',
    pillBg: 'bg-violet-glow/10',
    pillText: 'text-violet-glow',
    shadow: 'hover:shadow-glow-violet',
    ring: 'group-hover:ring-violet-glow/40',
    rgb: '139,92,246',
  },
  fuchsia: {
    text: 'text-fuchsia-glow',
    pillBg: 'bg-fuchsia-glow/10',
    pillText: 'text-fuchsia-glow',
    shadow: 'hover:shadow-glow-fuchsia',
    ring: 'group-hover:ring-fuchsia-glow/40',
    rgb: '236,72,153',
  },
  flare: {
    text: 'text-flare-glow',
    pillBg: 'bg-flare-glow/10',
    pillText: 'text-flare-glow',
    shadow: 'hover:shadow-glow-flare',
    ring: 'group-hover:ring-flare-glow/40',
    rgb: '249,115,22',
  },
  gold: {
    text: 'text-gold-glow',
    pillBg: 'bg-gold-glow/10',
    pillText: 'text-gold-glow',
    shadow: 'hover:shadow-glow-gold',
    ring: 'group-hover:ring-gold-glow/40',
    rgb: '251,191,36',
  },
  mint: {
    text: 'text-mint-glow',
    pillBg: 'bg-mint-glow/10',
    pillText: 'text-mint-glow',
    shadow: 'hover:shadow-glow-mint',
    ring: 'group-hover:ring-mint-glow/40',
    rgb: '45,212,191',
  },
};

export interface FeatureCardProps {
  href: string;
  phaseLabel?: string;
  title: string;
  description: string;
  status: 'working' | 'not-built';
  color?: GlowColor;
  icon?: React.ReactNode;
  index?: number;
  tall?: boolean;
}

export default function FeatureCard({
  href,
  title,
  description,
  status,
  color = 'violet',
  icon,
  index = 0,
}: FeatureCardProps) {
  const c = COLOR_MAP[color];
  const isWorking = status === 'working';
  const [flipped, setFlipped] = useState(false);
  const [justFlipped, setJustFlipped] = useState(false);

  function toggleFlip(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setFlipped((f) => !f);
    setJustFlipped(true);
    setTimeout(() => setJustFlipped(false), 700);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: 'easeOut' }}
      className="flip-scene min-h-[170px]"
    >
      <div
        className={`flip-card ${flipped ? 'is-flipped' : ''}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${title} card — press to flip and reveal ${flipped ? 'overview' : 'details'}`}
        onClick={toggleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') toggleFlip(e as unknown as React.MouseEvent);
        }}
      >
        {/* FRONT FACE */}
        <div
          className={`flip-face glass rounded-2xl p-5 flex flex-col cursor-pointer transition-shadow duration-300 ${
            isWorking ? `${c.shadow} ring-1 ring-transparent ${c.ring}` : 'opacity-60'
          }`}
        >
          {justFlipped && !flipped && <span className="sheen-sweep rounded-2xl" />}
          <div className="flex items-start justify-between mb-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.pillBg} ${
                isWorking ? c.text : 'text-slate-500'
              }`}
            >
              {icon}
            </div>
            {isWorking ? (
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${c.pillText} flex items-center gap-1`}>
                <span className={`w-1.5 h-1.5 rounded-full bg-current animate-pulse-slow`} />
                live
              </span>
            ) : (
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">soon</span>
            )}
          </div>

          <h3 className={`font-display font-extrabold text-lg mb-1.5 ${isWorking ? 'text-white' : 'text-slate-400'}`}>
            {title}
          </h3>

          <p className="text-sm text-slate-400 leading-relaxed flex-1 line-clamp-2">{description}</p>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Tap to flip</span>
            {!isWorking && <span className="text-[11px] text-slate-500 uppercase font-medium">Not yet built</span>}
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className="flip-face flip-face-back glass-strong rounded-2xl p-5 flex flex-col cursor-pointer"
          style={{ boxShadow: `0 0 0 1px rgba(${c.rgb},0.25), 0 12px 40px -10px rgba(${c.rgb},0.4)` }}
        >
          {justFlipped && flipped && <span className="sheen-sweep rounded-2xl" />}
          <p className={`text-[11px] font-semibold uppercase tracking-wider mb-2 ${c.pillText}`}>{title}</p>
          <p className="text-sm text-slate-200 leading-relaxed flex-1">{description}</p>

          {isWorking ? (
            <Link
              href={href}
              onClick={(e) => e.stopPropagation()}
              className={`mt-3 inline-flex items-center justify-center gap-1.5 text-sm font-semibold rounded-xl py-2 px-3 transition-transform hover:scale-[1.03] text-white`}
              style={{ background: `linear-gradient(135deg, rgba(${c.rgb},0.9), rgba(${c.rgb},0.55))` }}
            >
              Launch <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500 uppercase tracking-wide font-medium">Not yet built</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
