import React, { useMemo, useRef } from 'react';
import { Download, Heart, RotateCcw, Upload, X } from 'lucide-react';
import type { AppSettings } from '@/types/task';
import { DEVELOPER_NAME, DEVELOPER_UPI_ID } from '@/utils/upi';
import { createNoAutofillProps } from '@/utils/noAutofill';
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

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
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
  const dateNoAutofill = useMemo(() => createNoAutofillProps('dt'), []);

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
        className="!w-[min(28rem,calc(100%-2rem))] !rounded-[28px] !p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight">
              Settings
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-0.5 text-xs">
              Exam target, daily rollover schedule, and local backups.
            </GlassDialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-current/10 hover:bg-current/15 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div data-overlay-scroll="" className="min-h-0 flex-1 overflow-y-auto space-y-5 text-sm pt-1">
          {/* Appearance Liquid Glass Switch */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3">
            <Switch
              checked={settings.theme === 'dark'}
              onChange={() => onToggleTheme()}
              label="Dark appearance"
              description="High-contrast obsidian workspace"
              color="#0F6FFF"
              size="md"
            />
          </div>

          {/* Target NEET exam date */}
          <div>
            <label
              htmlFor={dateNoAutofill.id}
              className="block text-xs font-medium opacity-75 mb-1.5"
            >
              Target NEET exam date
            </label>
            <input
              type="date"
              {...dateNoAutofill}
              value={settings.neetDate}
              onChange={(e) => {
                if (e.target.value) onChangeNeetDate(e.target.value);
              }}
              className="w-full rounded-2xl border border-current/15 bg-current/[0.05] px-4 py-2.5 text-sm font-mono tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
            />
          </div>

          {/* Rollover Hour */}
          <div>
            <label
              htmlFor="settings-rollover-hour"
              className="block text-xs font-medium opacity-75 mb-1.5"
            >
              New day starts at
            </label>
            <select
              id="settings-rollover-hour"
              autoComplete="off"
              value={String(settings.rolloverHour)}
              onChange={(e) => onChangeRolloverHour(Number(e.target.value))}
              className="w-full rounded-2xl border border-current/15 bg-[var(--surface-panel)] text-[var(--ink-primary)] px-4 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
            >
              <option value="4">4:00 AM (Default for late-night study)</option>
              <option value="0">12:00 AM (Midnight)</option>
              <option value="3">3:00 AM</option>
              <option value="5">5:00 AM</option>
            </select>
          </div>

          {/* Support the Developer (UPI Donation) */}
          <div className="rounded-2xl border border-[#0F6FFF]/22 bg-gradient-to-br from-[#0F6FFF]/[0.09] via-current/[0.03] to-transparent p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold">
                  Support the developer
                </div>
                <p className="mt-0.5 text-xs opacity-75 leading-relaxed">
                  Crafted by {DEVELOPER_NAME} · <span className="font-mono">{DEVELOPER_UPI_ID}</span>
                </p>
              </div>
              <Heart className="size-4 text-[#ff453a] fill-[#ff453a] shrink-0 mt-0.5" aria-hidden="true" />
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

          {/* Backup & Restore */}
          <div>
            <div className="text-xs font-medium opacity-75 mb-2">Backup &amp; restore</div>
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
          </div>

          {/* Reset Data */}
          <div className="pt-3 border-t border-current/10">
            <button
              type="button"
              onClick={onRequestReset}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e5484d]/12 px-4 py-2.5 text-xs font-semibold text-[#e5484d] dark:text-[#ff6369] hover:bg-[#e5484d]/20 transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset all data</span>
            </button>
          </div>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
};
