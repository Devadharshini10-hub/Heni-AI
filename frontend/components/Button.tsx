'use client';

import { ButtonHTMLAttributes, forwardRef } from 'react';
import { GlowColor } from './FeatureCard';

const COLOR_RGB: Record<GlowColor, string> = {
  violet: '139,92,246',
  fuchsia: '236,72,153',
  flare: '249,115,22',
  gold: '251,191,36',
  mint: '45,212,191',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  color?: GlowColor | 'clay';
  size?: 'sm' | 'md';
}

/**
 * Shared button. `primary` uses a gradient fill in the given accent color,
 * `secondary` is the glass surface used for less prominent actions,
 * `ghost` is text-only, `danger` is for destructive actions (delete, etc).
 *
 * `color="clay"` is the flat (non-gradient) Slate-redesign accent — use this
 * on pages migrated to the new neutral-graphite direction instead of the
 * gradient colors above, which belong to the legacy Aurora Flip look.
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', color = 'violet', size = 'md', className = '', children, ...props }, ref) => {
    const isClay = color === 'clay';
    const rgb = isClay ? null : COLOR_RGB[color as GlowColor];
    const sizeCls = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm';

    const base = `inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed ${sizeCls}`;

    const variantCls = {
      primary: isClay ? 'bg-clay text-graphite-950 hover:bg-clay-bright' : 'text-white hover:scale-[1.02] active:scale-[0.98] shadow-lg',
      secondary: isClay ? 'slate-surface text-graphite-200 hover:text-graphite-100 hover:border-graphite-500' : 'glass text-slate-300 hover:text-white hover:border-white/20',
      ghost: isClay ? 'text-graphite-400 hover:text-graphite-100 bg-transparent' : 'text-slate-400 hover:text-white bg-transparent',
      danger: 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20',
    }[variant];

    const style =
      variant === 'primary' && !isClay
        ? {
            background: `linear-gradient(135deg, rgba(${rgb},1), rgba(${rgb},0.7))`,
            boxShadow: `0 8px 24px -8px rgba(${rgb},0.5)`,
          }
        : undefined;

    return (
      <button ref={ref} className={`${base} ${variantCls} ${className}`} style={style} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
