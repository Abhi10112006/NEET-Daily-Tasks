import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TaskCategory, TaskType } from '@/types/task';
import { haptic } from '@/utils/config';
import { createNoAutofillProps } from '@/utils/noAutofill';
import {
  GlassButton,
  GlassInput,
  GlassTabs,
  type GlassTabOption,
} from '@/components/liquid-glass';

interface AddTaskCardProps {
  onAddTask: (text: string, type: TaskType, category: TaskCategory) => void;
}

const REPEAT_OPTIONS: readonly GlassTabOption<TaskType>[] = [
  { value: 'once', label: 'Clear tomorrow' },
  { value: 'daily', label: 'Repeat daily' },
];

const CATEGORY_OPTIONS: readonly GlassTabOption<TaskCategory>[] = [
  { value: 'Study', label: 'Study' },
  { value: 'Home', label: 'Home' },
  { value: 'Health', label: 'Health' },
  { value: 'Other', label: 'Other' },
];

export const AddTaskCard: React.FC<AddTaskCardProps> = ({ onAddTask }) => {
  const [text, setText] = useState('');
  const [selectedType, setSelectedType] = useState<TaskType>('once');
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory>('Study');
  const noAutofill = useMemo(() => createNoAutofillProps('nt'), []);

  const submitTask = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    haptic();
    onAddTask(trimmed, selectedType, selectedCategory);
    setText('');
  };

  return (
    <section
      aria-label="Create task"
      className="relative rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]"
    >
      {/* Non-form group prevents Android Chrome & iOS Safari from attaching form autofill toolbars above the keyboard */}
      <div role="group" aria-label="New task controls" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <GlassInput
            size="lg"
            value={text}
            onValueChange={(next) => setText(next)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitTask();
              }
            }}
            enterKeyHint="done"
            {...noAutofill}
            placeholder="Add a task for today..."
            aria-label="Add a task for today"
            clearLabel="Clear task text"
            className="!w-auto min-w-0 flex-1"
          />
          <GlassButton
            type="button"
            size="lg"
            material="tinted"
            tempo="quick"
            onClick={submitTask}
            icon={<Plus className="size-4" />}
            iconPosition="start"
            className="bg-[#0F6FFF] text-white dark:bg-[#2E85FF] dark:text-white !px-5"
          >
            Add
          </GlassButton>
        </div>

        {/* Liquid Glass Traveling-Lens Segmented Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <GlassTabs
            aria-label="Task repeat type"
            size="sm"
            value={selectedType}
            onValueChange={(val) => {
              haptic();
              setSelectedType(val);
            }}
            options={REPEAT_OPTIONS}
          />

          <GlassTabs
            aria-label="Task category"
            size="sm"
            value={selectedCategory}
            onValueChange={(val) => {
              haptic();
              setSelectedCategory(val);
            }}
            options={CATEGORY_OPTIONS}
          />
        </div>
      </div>
    </section>
  );
};
