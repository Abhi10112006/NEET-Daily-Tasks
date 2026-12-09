import React from 'react';
import { Check, X } from 'lucide-react';
import type { DayHistory } from '@/types/task';
import { LEVELS, getCurrentLevel } from '@/utils/config';
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
} from '@/components/liquid-glass';

interface JourneyModalProps {
  open: boolean;
  dayNumber: number;
  streak: number;
  history: DayHistory[];
  onClose: () => void;
}

export const JourneyModal: React.FC<JourneyModalProps> = ({
  open,
  dayNumber,
  streak,
  history,
  onClose,
}) => {
  const historyMap = new Map<number, DayHistory['status']>();
  history.forEach((h) => historyMap.set(h.dayNumber, h.status));
  const currentLvl = getCurrentLevel(streak);

  return (
    <GlassDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <GlassDialogContent className="!w-[min(36rem,calc(100%-2rem))] !rounded-[28px] !p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight">
              100-Day Progress
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-0.5 text-xs font-mono tabular-nums">
              Day {Math.min(dayNumber, 100)} of 100 · {streak} day streak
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

        <div data-overlay-scroll="" className="min-h-0 flex-1 overflow-y-auto pr-1 -mr-1 space-y-5">
          {/* 10x10 Day Grid */}
          <div>
            <div className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: 100 }, (_, i) => {
                const d = i + 1;
                const status = historyMap.get(d);
                const isToday = d === dayNumber;

                let cellClass = 'bg-current/[0.06] opacity-70';
                if (status === 'done') {
                  cellClass = 'bg-[#30d158] text-[#052210] font-semibold opacity-100';
                } else if (status === 'saved') {
                  cellClass = 'bg-[#f59e0b] text-[#2e1500] font-semibold opacity-100';
                } else if (isToday) {
                  cellClass =
                    'ring-2 ring-[#0F6FFF] dark:ring-[#2E85FF] bg-[#0F6FFF]/12 text-[#0F6FFF] dark:text-[#5aa9ff] font-semibold opacity-100';
                }

                return (
                  <div
                    key={d}
                    title={`Day ${d}${status ? ` (${status})` : isToday ? ' (today)' : ''}`}
                    className={`aspect-square rounded-lg font-mono text-[10px] tabular-nums flex items-center justify-center select-none ${cellClass}`}
                  >
                    {d}
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] opacity-75">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-[#30d158] inline-block" />
                Done
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-[#f59e0b] inline-block" />
                Saved
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm ring-2 ring-[#0F6FFF] inline-block" />
                Today
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-current/15 inline-block" />
                Upcoming
              </span>
            </div>
          </div>

          {/* 7 Levels List */}
          <div className="border-t border-current/10 pt-4">
            <h3 className="font-display text-sm font-semibold mb-2.5">Your 7 Levels</h3>
            <div className="divide-y divide-current/8 rounded-2xl border border-current/10 overflow-hidden">
              {LEVELS.map((l) => {
                const isCurrent = l.level === currentLvl.level;
                const unlocked = streak >= l.minDay;
                return (
                  <div
                    key={l.level}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${
                      isCurrent ? 'bg-[#0F6FFF]/12 font-semibold' : ''
                    }`}
                  >
                    <span>
                      Level {l.level} · {l.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums opacity-75">
                      <span>{l.range}</span>
                      {unlocked && !isCurrent && <Check className="size-3.5 text-[#30d158]" />}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
};
