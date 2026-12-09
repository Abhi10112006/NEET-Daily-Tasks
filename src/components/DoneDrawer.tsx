import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import type { Task } from '@/types/task';
import { Checkbox } from '@/components/liquid-glass';
import { haptic } from '@/utils/config';

interface DoneDrawerProps {
  doneTasks: Task[];
  onUndoTask: (id: string) => void;
}

export const DoneDrawer: React.FC<DoneDrawerProps> = ({ doneTasks, onUndoTask }) => {
  const [expanded, setExpanded] = useState(false);

  if (doneTasks.length === 0) return null;

  return (
    <section aria-label="Completed tasks">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-4 py-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] cursor-pointer"
      >
        <span>
          Done today{' '}
          <span className="font-mono tabular-nums text-[var(--ink-primary)]">({doneTasks.length})</span>
        </span>
        <ChevronDown
          className={`size-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 space-y-2">
              {doneTasks.map((task) => {
                const cadenceText =
                  task.type === 'daily' ? 'Resets tomorrow' : 'Clears tomorrow';
                const meta = [task.category || 'Other', cadenceText].join(' · ');

                return (
                  <div
                    key={task.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3 opacity-80 transition-opacity hover:opacity-100"
                  >
                    <div className="min-w-0 flex-1 [&_label>span:first-child]:line-through [&_label>span:first-child]:opacity-75">
                      <Checkbox
                        shape="rounded"
                        size="md"
                        color="#30d158"
                        checked={true}
                        label={task.text}
                        description={meta}
                        onChange={() => {
                          haptic();
                          onUndoTask(task.id);
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
