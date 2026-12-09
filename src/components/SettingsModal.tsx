import React, { useRef } from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  Download,
  Heart,
  Palette,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type { AppSettings } from '@/types/task';
import { DEVELOPER_NAME, DEVELOPER_UPI_ID } from '@/utils/upi';
import { ExamCalendarPicker } from '@/components/ExamCalendarPicker';
import { LiquidRolloverSelect } from '@/components/LiquidRolloverSelect';
import { GlassButton, Switch } from '@/components/liquid-glass';

interface SettingsViewProps {
  studyDateKey: string;
  settings: AppSettings;
  onToggleTheme: () => void;
  onOpenDonate: () => void;
  onChangeNeetDate: (date: string) => void;
  onChangeRolloverHour: (hour: number) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onRequestReset: () => void;
}

const sectionMotion = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.26, delay, ease: [0.22, 1, 0.36, 1] as const },
});

export const SettingsModal: React.FC<SettingsViewProps> = ({
  studyDateKey,
  settings,
  onToggleTheme,
  onOpenDonate,
  onChangeNeetDate,
  onChangeRolloverHour,
  onExport,
  onImport,
  onRequestReset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section aria-label="Settings" className="w-full space-y-6">
      {/* Full-Screen Page Header (No X button) */}
      <div>
        <h1 className="font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
          Settings
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)]">
          Exam target calendar, daily rollover schedule, backups, and developer support.
        </p>
      </div>

      {/* Spacious 2-Column Full-Screen Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Exam Calendar & Daily Rollover */}
        <motion.section
          {...sectionMotion(0.03)}
          className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            <CalendarClock className="size-4" />
            <span>Exam &amp; Daily Rhythm</span>
          </div>

          {/* Custom Target Exam Calendar Date Chooser */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--ink-secondary)] px-0.5">
              Target NEET exam date
            </div>
            <ExamCalendarPicker
              studyDateKey={studyDateKey}
              value={settings.neetDate}
              onChange={onChangeNeetDate}
            />
          </div>

          {/* Liquid Glass Swelling Dropdown for New Day Start */}
          <div className="border-t border-[var(--border-hairline)] pt-5">
            <LiquidRolloverSelect
              value={settings.rolloverHour}
              onChange={onChangeRolloverHour}
            />
          </div>
        </motion.section>

        {/* Right Column: Appearance, Developer Support, Backup & Reset */}
        <div className="space-y-6">
          {/* Appearance Card */}
          <motion.section
            {...sectionMotion(0.07)}
            className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 space-y-3.5 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <Palette className="size-4" />
              <span>Workspace Appearance</span>
            </div>
            <div className="rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3.5">
              <Switch
                checked={settings.theme === 'dark'}
                onChange={() => onToggleTheme()}
                label="Dark appearance"
                description="High-contrast obsidian workspace"
                color="#0F6FFF"
                size="md"
              />
            </div>
          </motion.section>

          {/* Support the Developer (UPI Donation) Card */}
          <motion.section
            {...sectionMotion(0.11)}
            className="rounded-[28px] border border-[#0F6FFF]/25 bg-gradient-to-br from-[#0F6FFF]/[0.11] via-[var(--surface-panel)]/90 to-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                  Support the developer
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-relaxed">
                  Crafted by {DEVELOPER_NAME} ·{' '}
                  <span className="font-mono text-[var(--ink-primary)]">
                    {DEVELOPER_UPI_ID}
                  </span>
                </p>
              </div>
              <Heart
                className="size-5 text-[#ff453a] fill-[#ff453a] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            </div>
            <GlassButton
              size="md"
              material="tinted"
              tempo="quick"
              onClick={onOpenDonate}
              icon={<Heart className="size-3.5" />}
              iconPosition="start"
              className="w-full justify-center bg-[#0F6FFF] text-white dark:bg-[#2E85FF] dark:text-white"
            >
              Donate via UPI
            </GlassButton>
          </motion.section>

          {/* Data & Recovery Card */}
          <motion.section
            {...sectionMotion(0.15)}
            className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <ShieldAlert className="size-4" />
              <span>Data &amp; Recovery</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <GlassButton
                size="md"
                material="clear"
                onClick={onExport}
                icon={<Download className="size-3.5" />}
                iconPosition="start"
                className="w-full justify-center"
              >
                Export JSON
              </GlassButton>
              <GlassButton
                size="md"
                material="clear"
                onClick={() => fileInputRef.current?.click()}
                icon={<Upload className="size-3.5" />}
                iconPosition="start"
                className="w-full justify-center"
              >
                Import JSON
              </GlassButton>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                aria-label="Import backup JSON file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImport(file);
                  e.target.value = '';
                }}
              />
            </div>

            <button
              type="button"
              onClick={onRequestReset}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e5484d]/12 px-4 py-2.5 text-xs font-semibold text-[#e5484d] dark:text-[#ff6369] hover:bg-[#e5484d]/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset all data</span>
            </button>
          </motion.section>
        </div>
      </div>
    </section>
  );
};
