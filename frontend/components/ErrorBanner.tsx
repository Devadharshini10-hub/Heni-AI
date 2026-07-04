'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

export default function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;

  const isGroq403 = message.toLowerCase().includes('access denied') || message.toLowerCase().includes('403');
  const isAuthError = message.toLowerCase().includes('401') || message.toLowerCase().includes('invalid groq api key');

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.07] p-3.5 mb-4 text-sm"
    >
      <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-red-300 font-medium">{message}</p>
        {(isGroq403 || isAuthError) && (
          <p className="text-red-400/70 text-xs mt-1">
            This is a Groq account/key issue, not a bug in this page — check your API key's status at{' '}
            <span className="underline">console.groq.com</span>.
          </p>
        )}
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-red-400/60 hover:text-red-300 shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </motion.div>
  );
}
