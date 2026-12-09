import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { TaskCategory, TaskType } from '@/types/task';
import { haptic } from '@/utils/config';
import {
  GlassButton,
  GlassCard,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    haptic();
    onAddTask(trimmed, selectedType, selectedCategory);
    setText('');
  };

  return (
    <GlassCard blur={8} className="relative p-5 sm:p-6 border border-[var(--border-hairline)]">
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <GlassInput
            size="lg"
            value={text}
            onValueChange={(next) => setText(next)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-autocomplete="none"
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            placeholder="Add a task for today..."
            aria-label="Add a task for today"
            clearLabel="Clear task text"
            className="!w-auto min-w-0 flex-1"
          />
          <GlassButton
            type="submit"
            size="lg"
            material="tinted"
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
      </form>
    </GlassCard>
  );
};
