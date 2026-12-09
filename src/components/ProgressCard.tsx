import React, { useEffect, useState } from 'react';
import NumberFlow from '@number-flow/react';
import { ArrowUpRight } from 'lucide-react';
import type { DayHistory, ThemeMode } from '@/types/task';
import { LEVELS, formatReadableDate, getCurrentLevel } from '@/utils/config';
import { DotReason } from '@/components/dot-reason';
import { ProgressBar } from '@/components/interior/progress-bar';

interface ProgressCardProps {
  studyDateKey: string;
  dayNumber: number;
  neetDate: string;
  theme: ThemeMode;
  streak: number;
  streakSavers: number;
  totalTasks: number;
  doneTasks: number;
  history: DayHistory[];
  overlayOpen?: boolean;
  onOpenJourney: () => void;
  onOpenSettings: () => void;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({
  studyDateKey,
  dayNumber,
  neetDate,
  theme,
  streak,
  streakSavers,
  totalTasks,
  doneTasks,
  history,
  overlayOpen = false,
  onOpenJourney,
  onOpenSettings,
}) => {
  const [orbPaused, setOrbPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setPageHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const lvl = getCurrentLevel(streak);
  const nextLvl = LEVELS.find((l) => l.minDay > streak);
  const allDone = totalTasks > 0 && doneTasks === totalTasks;

  const target = new Date(neetDate + 'T00:00:00');
  const now = new Date();
  const daysLeft = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  const orbColor = allDone
    ? '#30d158'
    : theme === 'dark'
    ? '#5aa9ff'
    : '#0f6fff';

  // Build compact 14-day recent strip centered on current dayNumber
  const historyMap = new Map<number, DayHistory['status']>();
  history.forEach((h) => historyMap.set(h.dayNumber, h.status));
  const startDay = Math.max(1, Math.min(dayNumber - 6, 87));
  const recentDays = Array.from({ length: 14 }, (_, i) => startDay + i);

  return (
    <div className="relative rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-6 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]">
      {/* Top row: Date kicker, Streak readout & Oxyn DotReason Focus Orb */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
            <span>{formatReadableDate(studyDateKey)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Day {dayNumber} of 100</span>
          </div>

          <h2 className="mt-2 inline-flex items-baseline gap-1.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums leading-tight">
            <span>Day</span>
            <NumberFlow value={streak} />
            <span>Streak</span>
          </h2>

          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Level {lvl.level} · {lvl.name}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {nextLvl
              ? `${nextLvl.minDay - streak} more days to ${nextLvl.name}`
              : 'Top 100-Day Champion tier reached'}
          </p>
        </div>

        {/* Oxyn DotReason 3D Focus Orb */}
        <button
          type="button"
          onClick={() => setOrbPaused((p) => !p)}
          aria-label={orbPaused ? 'Resume focus orb animation' : 'Pause focus orb animation'}
          title={
            allDone
              ? 'All daily tasks solved — click to toggle motion'
              : orbPaused
              ? 'Paused — click to resume focus orb'
              : 'Active study focus — click to pause'
          }
          className="shrink-0 rounded-2xl p-1 transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
        >
          <DotReason
            size={76}
            density={10}
            dotSize={2.6}
            moves={4}
            duration={0.55}
            gap={0.45}
            tilt={18}
            pattern="grid"
            color={orbColor}
            backOpacity={0.22}
            paused={orbPaused || overlayOpen || pageHidden}
            label={allDone ? 'Daily goals solved' : 'Study focus active'}
          />
        </button>
      </div>

      {/* Layro Spring-Physics Progress Bar */}
      <div className="mt-6">
        <ProgressBar
          value={totalTasks > 0 ? doneTasks : 0}
          max={Math.max(totalTasks, 1)}
          label={`${doneTasks} of ${totalTasks} done today`}
          completeLabel="All tasks done for today"
        />
      </div>

      {/* Clean Unboxed Metrics Divider Row */}
      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-5">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Change target NEET exam date"
          className="group text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] rounded-lg"
        >
          <div className="flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
            <span>NEET countdown</span>
            <ArrowUpRight className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--ink-primary)] tabular-nums">
            <NumberFlow value={daysLeft} />{' '}
            <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">days</span>
          </div>
        </button>

        <div
          title="Earn 1 Streak Saver every 14 full days completed. Protects your streak if you miss a day."
        >
          <div className="text-xs text-[var(--ink-secondary)]">Streak savers</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--ink-primary)] tabular-nums">
            <NumberFlow value={streakSavers} />{' '}
            <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">
              {streakSavers === 1 ? 'shield' : 'shields'}
            </span>
          </div>
        </div>
      </div>

      {/* 14-Day Cadence Strip */}
      <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
        <div className="flex items-center justify-between text-xs mb-2.5">
          <span className="text-[var(--ink-secondary)]">14-day cadence</span>
          <button
            type="button"
            onClick={onOpenJourney}
            className="font-medium text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            Full 100-day grid
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5" aria-label="Recent 14-day progress strip">
          {recentDays.map((d) => {
            const status = historyMap.get(d);
            const isToday = d === dayNumber;

            let cellClass = 'bg-black/[0.05] dark:bg-white/[0.06] text-[var(--ink-muted)]';
            if (status === 'done') {
              cellClass = 'bg-[#30d158] text-[#052210] font-semibold';
            } else if (status === 'saved') {
              cellClass = 'bg-[#f59e0b] text-[#2e1500] font-semibold';
            } else if (isToday) {
              cellClass =
                'ring-1.5 ring-[#0F6FFF] dark:ring-[#2E85FF] bg-[#0F6FFF]/10 text-[#0F6FFF] dark:text-[#5aa9ff] font-semibold';
            }

            return (
              <div
                key={d}
                title={`Day ${d}${status ? ` (${status})` : isToday ? ' (today)' : ''}`}
                className={`flex h-7 items-center justify-center rounded-md font-mono text-[11px] tabular-nums select-none ${cellClass}`}
              >
                {d}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
