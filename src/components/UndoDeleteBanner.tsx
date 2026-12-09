import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { haptic } from '@/utils/config';

export interface UndoBannerPayload {
  id: string;
  title: string;
  description: string;
  onUndo: () => void;
}

interface UndoDeleteBannerProps {
  payload: UndoBannerPayload | null;
  onDismiss: () => void;
}

const UNDO_TIMEOUT_MS = 6500;

export const UndoDeleteBanner: React.FC<UndoDeleteBannerProps> = ({
  payload,
  onDismiss,
}) => {
  useEffect(() => {
    if (!payload) return;
    const timer = window.setTimeout(onDismiss, UNDO_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [payload, onDismiss]);

  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          key={payload.id}
          role="region"
          aria-label="Undo deleted task"
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 440, damping: 30 }}
          className="fixed inset-x-4 bottom-5 z-[75] mx-auto w-full max-w-md pointer-events-auto"
        >
          <div className="relative overflow-hidden rounded-[22px] border border-[var(--border-strong)] bg-[var(--surface-panel)]/95 backdrop-blur-2xl px-4 py-3 shadow-[0_20px_50px_rgb(0_0_0/0.24)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#e5484d]/14 text-[#e5484d] dark:text-[#ff6369]">
                  <Trash2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                    {payload.title}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)] truncate">
                    {payload.description}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    payload.onUndo();
                    onDismiss();
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F6FFF] px-3.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(15,111,255,0.35)] hover:brightness-110 active:scale-95 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] focus-visible:ring-offset-2"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    onDismiss();
                  }}
                  aria-label="Dismiss undo bar"
                  className="inline-flex size-7 items-center justify-center rounded-full bg-current/8 hover:bg-current/15 text-[var(--ink-secondary)] transition-colors cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Smooth countdown progress line */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: UNDO_TIMEOUT_MS / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left center' }}
              className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0F6FFF]/75"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
