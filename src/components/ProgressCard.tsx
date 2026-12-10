import React, { useEffect, useState } from 'react';
import NumberFlow from '@number-flow/react';
import { ArrowUpRight, Flame, Shield } from 'lucide-react';
import type { DayHistory, ThemeMode } from '@/types/task';
import {
  BADGES,
  RARITY_META,
  computeExamPacing,
  formatReadableDate,
  getHighestPrestigeBadge,
  getLevelProgress,
  getStreakMultiplier,
} from '@/utils/config';
import { DotReason } from '@/components/dot-reason';
import { ProgressBar } from '@/components/interior/progress-bar';
import { EmblemArt } from '@/components/EmblemArt';

interface ProgressCardProps {
  studyDateKey: string;
  dayNumber: number;
  neetDate: string;
  theme: ThemeMode;
  streak: number;
  bestStreak: number;
  xp: number;
  unlockedBadgeIds: string[];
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
  bestStreak,
  xp,
  unlockedBadgeIds,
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

  const levelInfo = getLevelProgress(xp);
  const pacing = computeExamPacing(studyDateKey, neetDate, dayNumber);
  const multiplier = getStreakMultiplier(streak);
  const allDone = totalTasks > 0 && doneTasks === totalTasks;
  const topBadge = getHighestPrestigeBadge(unlockedBadgeIds);
  const previewBadge = topBadge ?? BADGES[0];

  const orbColor = allDone
    ? '#30d158'
    : theme === 'dark'
    ? '#5aa9ff'
    : '#0f6fff';

  // Build compact 14-day recent strip aligned to adaptive sprint horizon
  const historyMap = new Map<number, DayHistory['status']>();
  history.forEach((h) => historyMap.set(h.dayNumber, h.status));
  const stripLen = Math.min(14, pacing.sprintTotalDays);
  const maxStart = Math.max(1, pacing.sprintTotalDays - stripLen + 1);
  const startDay = Math.max(1, Math.min(pacing.sprintDay - Math.floor(stripLen / 2), maxStart));
  const recentDays = Array.from({ length: stripLen }, (_, i) => startDay + i);

  return (
    <div className="relative rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-6 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]">
      {/* Top row: Date kicker, Streak readout & Oxyn DotReason Focus Orb */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
            <span>{formatReadableDate(studyDateKey)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Day {pacing.sprintDay} of {pacing.sprintTotalDays}
            </span>
          </div>

          <h2 className="mt-2 inline-flex items-baseline gap-1.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums leading-tight">
            <span>Day</span>
            <NumberFlow value={streak} />
            <span>Streak</span>
          </h2>

          {/* Authentic Level Emblem Medallion + Rank Readout */}
          <button
            type="button"
            onClick={onOpenJourney}
            className="mt-2.5 flex items-center gap-2.5 text-left group cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] rounded-xl"
          >
            <EmblemArt
              src={levelInfo.current.emblemSrc}
              alt={`Level ${levelInfo.current.level} ${levelInfo.current.name} emblem`}
              rarity={levelInfo.current.rarity}
              size="sm"
              unlocked
              priority
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                <span className="font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  Lv. {levelInfo.current.level} · {levelInfo.current.name}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                <span className={`font-medium ${RARITY_META[levelInfo.current.rarity].textClass}`}>
                  {RARITY_META[levelInfo.current.rarity].label}
                </span>
                {multiplier > 1 && (
                  <>
                    <span aria-hidden="true" className="opacity-35">·</span>
                    <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#f59e0b]">
                      <Flame className="size-3" />
                      {multiplier.toFixed(multiplier % 1 === 0 ? 1 : 2).replace(/\.0$/, '')}x XP
                    </span>
                  </>
                )}
              </div>
            </div>
          </button>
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

      {/* Slim XP Rank Progress Bar */}
      <button
        type="button"
        onClick={onOpenJourney}
        className="mt-4 w-full text-left group cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] rounded-xl"
      >
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
            <NumberFlow value={xp} /> XP
          </span>
          <span className="text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)] transition-colors">
            {levelInfo.next
              ? `${levelInfo.xpNeededForNext.toLocaleString()} XP to ${levelInfo.next.name}`
              : 'Max Champion rank achieved'}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0F6FFF] to-[#30d158] transition-all duration-500 ease-out"
            style={{ width: `${Math.max(4, levelInfo.percent)}%` }}
          />
        </div>
      </button>

      {/* Layro Spring-Physics Daily Progress Bar */}
      <div className="mt-5">
        <ProgressBar
          value={totalTasks > 0 ? doneTasks : 0}
          max={Math.max(totalTasks, 1)}
          label={`${doneTasks} of ${totalTasks} done today`}
          completeLabel="All tasks done for today"
        />
      </div>

      {/* Clean Unboxed Metrics Divider Row */}
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-4">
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
            <NumberFlow value={pacing.daysLeft} />{' '}
            <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">days</span>
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
            {pacing.phaseTitle}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenJourney}
          title={`Best streak: ${bestStreak} days · Earn 1 Streak Saver every 14 full days completed.`}
          className="group text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] rounded-lg"
        >
          <div className="flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
            <span>Shields &amp; Badges</span>
            <ArrowUpRight className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <div className="mt-1 flex items-center gap-3 font-mono text-lg font-semibold text-[var(--ink-primary)] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Shield className="size-3.5 text-[#f59e0b]" />
              <NumberFlow value={streakSavers} />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <EmblemArt
                src={previewBadge.emblemSrc}
                alt={topBadge ? `${topBadge.name} badge` : 'Badges trophy case'}
                rarity={previewBadge.rarity}
                size="xs"
                unlocked={Boolean(topBadge)}
                showLockIndicator={false}
              />
              <span>
                <NumberFlow value={unlockedBadgeIds.length} />
                <span className="font-sans text-[11px] font-normal text-[var(--ink-muted)]">
                  /{BADGES.length}
                </span>
              </span>
            </span>
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
            {topBadge ? `Top: ${topBadge.name}` : `Best streak: ${bestStreak}d`}
          </div>
        </button>
      </div>

      {/* Recent Sprint Cadence Strip */}
      <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
        <div className="flex items-center justify-between text-xs mb-2.5">
          <span className="text-[var(--ink-secondary)]">{stripLen}-day cadence</span>
          <button
            type="button"
            onClick={onOpenJourney}
            className="font-medium text-[var(--accent-primary)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            Full {pacing.sprintTotalDays}-day grid
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5" aria-label="Recent progress strip">
          {recentDays.map((d) => {
            const status = historyMap.get(d);
            const isToday = d === pacing.sprintDay;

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
