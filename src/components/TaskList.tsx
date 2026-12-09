import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import type { Task, TaskCategory } from '@/types/task';
import { haptic } from '@/utils/config';
import {
  Checkbox,
  GREEN_WAVE_COLORS,
  GlassButton,
  GlassInput,
  GlassTabs,
  sweepFrom,
  sweepPage,
  warmSweep,
  type GlassTabOption,
} from '@/components/liquid-glass';

type FilterCategory = 'All' | TaskCategory;

const FILTER_OPTIONS: readonly GlassTabOption<FilterCategory>[] = [
  { value: 'All', label: 'All' },
  { value: 'Study', label: 'Study' },
  { value: 'Home', label: 'Home' },
  { value: 'Health', label: 'Health' },
  { value: 'Other', label: 'Other' },
];

interface TaskListProps {
  allTasksCount: number;
  todoTasks: Task[];
  onCompleteTask: (id: string) => void;
  onEditTask: (id: string, newText: string) => void;
  onDeleteTask: (id: string) => void;
  onClearAll: () => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  allTasksCount,
  todoTasks,
  onCompleteTask,
  onEditTask,
  onDeleteTask,
  onClearAll,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<FilterCategory>('All');
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const firstTaskId = todoTasks[0]?.id;

  // Warm the Liquid Glass WebGL2 wave shaders quietly once idle so the first checkmark sweep is immediate
  useEffect(() => {
    if (!firstTaskId) return;
    const rowEl = rowRefs.current.get(firstTaskId);
    const controlEl = rowEl?.querySelector('[role="checkbox"]') ?? rowEl;
    if (!controlEl) return;
    let unwarm: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      unwarm = warmSweep(controlEl, 'center');
    }, 3000);
    return () => {
      window.clearTimeout(timer);
      unwarm?.();
    };
  }, [firstTaskId]);

  const handleCompleteWithSweep = (taskId: string, checked: boolean) => {
    if (!checked || completingId !== null) return;
    haptic();
    setCompletingId(taskId);

    const rowEl = rowRefs.current.get(taskId);
    const originEl = rowEl?.querySelector('[role="checkbox"]') ?? rowEl;

    let committed = false;
    const commitCompletion = () => {
      if (committed) return;
      committed = true;
      flushSync(() => {
        onCompleteTask(taskId);
        setCompletingId((curr) => (curr === taskId ? null : curr));
      });
    };

    if (originEl) {
      const started = sweepPage({
        ...sweepFrom(originEl, 'center'),
        colors: GREEN_WAVE_COLORS,
        // Brief pause lets the Liquid Glass Checkbox draw its green tick before the wave crest erupts
        work: new Promise<void>((resolve) => setTimeout(resolve, 120)),
        tune: {
          gather: 200,
          snap: 130,
          letGo: 170,
          beat: 0,
        },
        change: commitCompletion,
      });
      if (started) {
        // Failsafe ensures rapid interactions or interrupted transitions can never leave rows locked
        window.setTimeout(commitCompletion, 900);
        return;
      }
    }

    // Fallback when reduced motion, no WebGL2, or another sweep is mid-flight
    window.setTimeout(commitCompletion, 160);
  };

  const startEdit = (task: Task) => {
    setEditingId(task.id);
    setEditText(task.text);
  };

  const saveEdit = (id: string) => {
    if (editText.trim()) {
      onEditTask(id, editText.trim());
    }
    setEditingId(null);
  };

  const filteredTasks =
    filterCategory === 'All'
      ? todoTasks
      : todoTasks.filter((t) => (t.category || 'Other') === filterCategory);

  const showAllDone = allTasksCount > 0 && todoTasks.length === 0;

  return (
    <section aria-label="Active tasks" className="space-y-4">
      {/* Header + Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
            To do{' '}
            <span className="font-mono text-sm font-medium text-[var(--ink-secondary)] tabular-nums">
              ({filteredTasks.length})
            </span>
          </h2>
          {allTasksCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-danger)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Clear all
            </button>
          )}
        </div>

        {todoTasks.length > 0 && (
          <GlassTabs
            aria-label="Filter tasks by category"
            size="sm"
            value={filterCategory}
            onValueChange={setFilterCategory}
            options={FILTER_OPTIONS}
          />
        )}
      </div>

      {/* Empty State */}
      {allTasksCount === 0 && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-6 py-10 text-center">
          <p className="text-sm font-medium text-[var(--ink-primary)]">No tasks scheduled yet</p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Add your first NEET study target or daily habit above to start your streak.
          </p>
        </div>
      )}

      {/* Filtered Empty State */}
      {todoTasks.length > 0 && filteredTasks.length === 0 && (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-6 py-8 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            No pending tasks in <span className="font-medium text-[var(--ink-primary)]">{filterCategory}</span>.
          </p>
          <button
            type="button"
            onClick={() => setFilterCategory('All')}
            className="mt-2 text-xs font-medium text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer"
          >
            Show all categories
          </button>
        </div>
      )}

      {/* Task Rows */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {filteredTasks.map((task) => {
            const isPending = (task.pendingDays || 0) > 0;
            const pendingText =
              task.pendingDays === 1 ? 'Left from yesterday' : `Pending ${task.pendingDays} days`;
            const isEditing = editingId === task.id;
            const isCompleting = completingId === task.id;

            const metaParts = [
              isPending ? pendingText : null,
              task.category || 'Other',
              task.type === 'daily' ? 'Repeats daily' : 'Clears tomorrow',
            ].filter(Boolean);

            return (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.8 }}
                ref={(el) => {
                  if (el) rowRefs.current.set(task.id, el);
                  else rowRefs.current.delete(task.id);
                }}
                data-sweep-keep=""
                className="group relative flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-4 py-3.5 transition-colors duration-150 hover:border-[var(--border-strong)]"
              >
                {isEditing ? (
                  <div className="flex w-full items-center gap-2">
                    <GlassInput
                      size="sm"
                      value={editText}
                      autoFocus
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-autocomplete="none"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-form-type="other"
                      onValueChange={(val) => setEditText(val)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(task.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      aria-label={`Edit ${task.text}`}
                      className="!w-auto min-w-0 flex-1"
                    />
                    <GlassButton
                      size="sm"
                      material="tinted"
                      onClick={() => saveEdit(task.id)}
                      className="bg-[#0F6FFF] text-white"
                      icon={<Check className="size-3.5" />}
                    >
                      Save
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel editing"
                      className="inline-flex size-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <Checkbox
                        shape="rounded"
                        size="md"
                        color="#30d158"
                        checked={isCompleting}
                        disabled={completingId !== null && !isCompleting}
                        label={task.text}
                        description={metaParts.join(' · ')}
                        onChange={(checked) => handleCompleteWithSweep(task.id, checked)}
                      />
                    </div>

                    <div className="flex items-center gap-1 shrink-0 opacity-80 sm:opacity-60 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        aria-label={`Edit ${task.text}`}
                        title="Edit task"
                        className="inline-flex size-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          haptic();
                          onDeleteTask(task.id);
                        }}
                        aria-label={`Delete ${task.text}`}
                        title="Delete task"
                        className="inline-flex size-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-red-500/10 hover:text-[var(--accent-danger)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* All Done State */}
      {showAllDone && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="rounded-2xl border border-[#30d158]/30 bg-[#30d158]/[0.08] px-6 py-7 text-center"
        >
          <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-[#30d158] text-[#052210]">
            <Check className="size-5 stroke-[2.75]" />
          </div>
          <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
            All tasks done for today
          </h3>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Daily tasks reset at rollover; one-time tasks clear automatically tomorrow.
          </p>
        </motion.div>
      )}
    </section>
  );
};
