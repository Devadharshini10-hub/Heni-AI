'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
  flat = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: string;
  /** Set true on Slate-styled pages to drop the legacy gradient glow border. */
  flat?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={
              flat
                ? `slate-surface-raised rounded-xl p-6 w-full ${maxWidth} max-h-[85vh] overflow-y-auto`
                : `glass-strong rounded-2xl p-6 w-full ${maxWidth} max-h-[85vh] overflow-y-auto border-gradient-glow`
            }
            onClick={(e) => e.stopPropagation()}
          >
            {title && (
              <div className="flex justify-between items-start mb-4">
                <h2 className={flat ? 'text-lg font-medium text-graphite-100' : 'text-lg font-display font-bold text-white'}>
                  {title}
                </h2>
                <button onClick={onClose} className={flat ? 'text-graphite-400 hover:text-graphite-100 transition-colors' : 'text-slate-500 hover:text-white transition-colors'}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
