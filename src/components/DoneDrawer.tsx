import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { CheckCircle2, ChevronDown, RotateCcw, Sparkles } from 'lucide-react';
import type { Task } from '@/types/task';
import { Checkbox } from '@/components/liquid-glass';
import { getTaskXpValue, haptic } from '@/utils/config';

interface DoneDrawerProps {
  doneTasks: Task[];
  streak: number;
  onUndoTask: (id: string) => void;
}

export const DoneDrawer: React.FC<DoneDrawerProps> = ({
  doneTasks,
  streak,
  onUndoTask,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [restoringIds, setRestoringIds] = useState<Record<string, boolean>>({});
  const scrollTimerRef = useRef<number | null>(null);

  const earnedXp = useMemo(
    () => doneTasks.reduce((sum, t) => sum + getTaskXpValue(t, streak), 0),
    [doneTasks, streak]
  );

  const scrollToPageBottom = useCallback(() => {
    const targetTop = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, []);

  // Automatically scroll down smoothly to the very end of the screen when opening Completed tasks
  useEffect(() => {
    if (!expanded) return;
    const t1 = window.setTimeout(scrollToPageBottom, 110);
    const t2 = window.setTimeout(scrollToPageBottom, 320);
    scrollTimerRef.current = t2;
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      scrollTimerRef.current = null;
    };
  }, [expanded, scrollToPageBottom]);

  if (doneTasks.length === 0) return null;

  const triggerRestore = (taskId: string) => {
    if (restoringIds[taskId]) return;
    haptic();
    setRestoringIds((prev) => ({ ...prev, [taskId]: true }));
    window.setTimeout(() => {
      onUndoTask(taskId);
      setRestoringIds((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }, 240);
  };

  return (
    <section
      aria-label="Completed tasks"
      className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl overflow-hidden shadow-[0_6px_22px_rgb(0_0_0/0.03)] dark:shadow-[0_10px_30px_rgb(0_0_0/0.22)]"
    >
      {/* Interactive Header Trigger */}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          haptic();
          setExpanded((v) => !v);
        }}
        className="group flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-current/[0.03] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F6FFF]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-[#30d158]/15 text-[#22a947] dark:text-[#4ade80]">
            <CheckCircle2 className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
              <span>Completed today</span>
              <span className="inline-flex items-center rounded-md bg-current/[0.08] px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums">
                <NumberFlow value={doneTasks.length} />
              </span>
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] truncate">
              {expanded ? 'Uncheck or move any task back to To do' : 'Tap to review completed tasks'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#30d158]/12 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#22a947] dark:text-[#4ade80]">
            <Sparkles className="size-3" />
            <span>+<NumberFlow value={earnedXp} /> XP</span>
          </span>
          <motion.span
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="flex size-7 items-center justify-center rounded-full bg-current/[0.06] text-[var(--ink-secondary)] group-hover:bg-current/[0.11] transition-colors"
            aria-hidden="true"
          >
            <ChevronDown className="size-4" />
          </motion.span>
        </div>
      </button>

      {/* Smooth Expandable List */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="done-drawer-body"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.2 },
            }}
            onAnimationComplete={() => {
              if (expanded) scrollToPageBottom();
            }}
            className="overflow-hidden border-t border-[var(--border-hairline)]"
          >
            <div className="p-3 space-y-2">
              <AnimatePresence initial={false} mode="popLayout">
                {doneTasks.map((task, idx) => {
                  const isRestoring = Boolean(restoringIds[task.id]);
                  const cadenceText =
                    task.type === 'daily' ? 'Resets tomorrow' : 'Clears tomorrow';
                  const xpVal = getTaskXpValue(task, streak);
                  const meta = [task.category || 'Other', cadenceText, `+${xpVal} XP`].join(' · ');

                  return (
                    <motion.div
                      key={task.id}
                      layout="position"
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={
                        isRestoring
                          ? { opacity: 0.3, y: -14, scale: 0.96 }
                          : { opacity: 1, y: 0, scale: 1 }
                      }
                      exit={{ opacity: 0, y: -12, scale: 0.95 }}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 30,
                        delay: Math.min(idx * 0.035, 0.16),
                      }}
                      className={`group flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                        isRestoring
                          ? 'border-[#0F6FFF]/40 bg-[#0F6FFF]/[0.08]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div
                        className={`min-w-0 flex-1 transition-all duration-200 ${
                          isRestoring
                            ? '[&_label>span:first-child]:no-underline [&_label>span:first-child]:opacity-100'
                            : '[&_label>span:first-child]:line-through [&_label>span:first-child]:opacity-70'
                        }`}
                      >
                        <Checkbox
                          shape="rounded"
                          size="md"
                          color="#30d158"
                          checked={!isRestoring}
                          label={task.text}
                          description={isRestoring ? 'Moving back to To do…' : meta}
                          onChange={() => triggerRestore(task.id)}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => triggerRestore(task.id)}
                        aria-label={`Mark "${task.text}" incomplete`}
                        title="Move back to To do"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-current/10 bg-current/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink-secondary)] hover:border-[#0F6FFF]/35 hover:bg-[#0F6FFF]/10 hover:text-[#0F6FFF] dark:hover:text-[#6db5ff] active:scale-94 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
                      >
                        <RotateCcw
                          className={`size-3 transition-transform duration-200 ${
                            isRestoring ? '-rotate-180' : 'group-hover:-rotate-45'
                          }`}
                        />
                        <span>Restore</span>
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
