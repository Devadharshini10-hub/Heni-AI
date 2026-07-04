'use client';

import { GlowColor } from './FeatureCard';

const COLOR_RGB: Record<GlowColor, string> = {
  violet: '139,92,246',
  fuchsia: '236,72,153',
  flare: '249,115,22',
  gold: '251,191,36',
  mint: '45,212,191',
};

export default function Tabs<T extends string>({
  options,
  value,
  onChange,
  color = 'violet',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  color?: GlowColor;
}) {
  const rgb = COLOR_RGB[color];
  return (
    <div className="inline-flex gap-1 p-1 rounded-xl glass mb-5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
              active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            style={
              active
                ? { background: `linear-gradient(135deg, rgba(${rgb},0.95), rgba(${rgb},0.65))` }
                : undefined
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
