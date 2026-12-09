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
  X,
} from 'lucide-react';
import type { AppSettings } from '@/types/task';
import { DEVELOPER_NAME, DEVELOPER_UPI_ID } from '@/utils/upi';
import { ExamCalendarPicker } from '@/components/ExamCalendarPicker';
import { LiquidRolloverSelect } from '@/components/LiquidRolloverSelect';
import {
  GlassButton,
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
  Switch,
} from '@/components/liquid-glass';

interface SettingsModalProps {
  open: boolean;
  studyDateKey: string;
  settings: AppSettings;
  onClose: () => void;
  onToggleTheme: () => void;
  onOpenDonate: () => void;
  onChangeNeetDate: (date: string) => void;
  onChangeRolloverHour: (hour: number) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onRequestReset: () => void;
}

const sectionMotion = (delay: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.24, delay, ease: [0.22, 1, 0.36, 1] as const },
});

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  studyDateKey,
  settings,
  onClose,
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
    <GlassDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <GlassDialogContent
        dim={0.72}
        tint={0.88}
        blur={22}
        className="!w-[min(29rem,calc(100%-2rem))] !rounded-[30px] !p-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight">
              Settings
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-0.5 text-xs">
              Exam calendar, Liquid Glass rollover schedule, and backups.
            </GlassDialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-current/10 hover:bg-current/16 active:scale-92 transition-all cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Grouped Animated Menu */}
        <div
          data-overlay-scroll=""
          className="min-h-0 flex-1 overflow-y-auto pr-1 -mr-1 space-y-4 text-sm pt-1"
        >
          {/* Section 1: Appearance */}
          <motion.section {...sectionMotion(0.03)} className="space-y-2">
            <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider opacity-55">
              <Palette className="size-3.5" />
              <span>Workspace</span>
            </div>
            <div className="rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3">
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

          {/* Section 2: Target Exam & Rollover Schedule */}
          <motion.section {...sectionMotion(0.07)} className="space-y-3">
            <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider opacity-55">
              <CalendarClock className="size-3.5" />
              <span>Exam &amp; Daily Rhythm</span>
            </div>

            <div className="rounded-2xl border border-current/10 bg-current/[0.03] p-3.5 space-y-4">
              {/* Custom Target Exam Calendar Date Chooser */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium opacity-75 px-0.5">
                  Target NEET exam date
                </div>
                <ExamCalendarPicker
                  studyDateKey={studyDateKey}
                  value={settings.neetDate}
                  onChange={onChangeNeetDate}
                />
              </div>

              {/* Liquid Glass Swelling Dropdown for New Day Start */}
              <div className="border-t border-current/10 pt-3.5">
                <LiquidRolloverSelect
                  value={settings.rolloverHour}
                  onChange={onChangeRolloverHour}
                />
              </div>
            </div>
          </motion.section>

          {/* Section 3: Support the Developer */}
          <motion.section {...sectionMotion(0.11)}>
            <div className="rounded-2xl border border-[#0F6FFF]/22 bg-gradient-to-br from-[#0F6FFF]/[0.10] via-current/[0.03] to-transparent p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-display text-sm font-semibold">
                    Support the developer
                  </div>
                  <p className="mt-0.5 text-xs opacity-75 leading-relaxed">
                    Crafted by {DEVELOPER_NAME} ·{' '}
                    <span className="font-mono">{DEVELOPER_UPI_ID}</span>
                  </p>
                </div>
                <Heart
                  className="size-4 text-[#ff453a] fill-[#ff453a] shrink-0 mt-0.5"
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
            </div>
          </motion.section>

          {/* Section 4: Backup & Danger Zone */}
          <motion.section {...sectionMotion(0.15)} className="space-y-3">
            <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider opacity-55">
              <ShieldAlert className="size-3.5" />
              <span>Data &amp; Recovery</span>
            </div>

            <div className="rounded-2xl border border-current/10 bg-current/[0.03] p-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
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
            </div>
          </motion.section>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
};
