import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import {
  Award,
  Check,
  Compass,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { DayHistory } from '@/types/task';
import {
  BADGES,
  LEVELS,
  getLevelProgress,
  getStreakMultiplier,
  haptic,
} from '@/utils/config';
import { computeJourneyStats, getDayInspectorInfo } from '@/utils/journey';
import { ProgressBar } from '@/components/interior/progress-bar';
import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass';

type JourneyTab = 'map' | 'levels' | 'badges';

const JOURNEY_TABS: readonly GlassTabOption<JourneyTab>[] = [
  { value: 'map', label: 'Sprint Map' },
  { value: 'levels', label: '8 Levels' },
  { value: 'badges', label: 'Badges' },
];

interface JourneyViewProps {
  studyDateKey: string;
  neetDate: string;
  dayNumber: number;
  streak: number;
  bestStreak: number;
  xp: number;
  fullDaysCount: number;
  tasksCompletedTotal: number;
  studyTasksCompleted: number;
  unlockedBadgeIds: string[];
  history: DayHistory[];
}

export const JourneyModal: React.FC<JourneyViewProps> = ({
  studyDateKey,
  neetDate,
  dayNumber,
  streak,
  bestStreak,
  xp,
  fullDaysCount,
  tasksCompletedTotal,
  studyTasksCompleted,
  unlockedBadgeIds,
  history,
}) => {
  const [tab, setTab] = useState<JourneyTab>('map');

  const stats = useMemo(
    () => computeJourneyStats(dayNumber, history, studyDateKey, neetDate),
    [dayNumber, history, studyDateKey, neetDate]
  );

  const [selectedDay, setSelectedDay] = useState<number>(() => stats.activeDay);

  const historyMap = useMemo(() => {
    const map = new Map<number, DayHistory['status']>();
    history.forEach((h) => map.set(h.dayNumber, h.status));
    return map;
  }, [history]);

  const unlockedSet = useMemo(() => new Set(unlockedBadgeIds), [unlockedBadgeIds]);
  const levelProgress = useMemo(() => getLevelProgress(xp), [xp]);
  const multiplier = getStreakMultiplier(streak);

  const clampedSelected = Math.max(1, Math.min(stats.sprintTotalDays, selectedDay));
  const selectedInfo = getDayInspectorInfo(
    clampedSelected,
    stats.activeDay,
    historyMap.get(clampedSelected),
    stats.sprintTotalDays
  );

  const statusTone =
    selectedInfo.status === 'done'
      ? 'text-[#30d158]'
      : selectedInfo.status === 'saved'
      ? 'text-[#f59e0b]'
      : selectedInfo.status === 'today'
      ? 'text-[#0F6FFF] dark:text-[#5aa9ff]'
      : 'opacity-70';

  const getBadgeProgressLabel = (badgeId: string): string => {
    const topStreak = Math.max(bestStreak, streak);
    switch (badgeId) {
      case 'first_spark':
        return `${Math.min(1, tasksCompletedTotal)}/1 task`;
      case 'clean_sweep':
        return `${Math.min(1, fullDaysCount)}/1 day`;
      case 'ignition_3':
        return `${Math.min(3, topStreak)}/3 streak`;
      case 'week_warrior':
        return `${Math.min(7, topStreak)}/7 streak`;
      case 'shield_bearer':
        return `${Math.min(14, fullDaysCount)}/14 days`;
      case 'study_50':
        return `${Math.min(50, studyTasksCompleted)}/50 study`;
      case 'month_mastery':
        return `${Math.min(30, topStreak)}/30 streak`;
      case 'halfway_hero':
        return `${Math.min(50, fullDaysCount)}/50 days`;
      case 'final_countdown':
        return stats.examPacing.daysLeft <= 30
          ? 'Active window'
          : `${stats.examPacing.daysLeft}d away`;
      case 'sprint_legend':
        return `${Math.min(100, fullDaysCount)}/100 days`;
      default:
        return '';
    }
  };

  return (
    <section aria-label="Exam sprint tracker" className="w-full space-y-6">
      {/* Full-Screen Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-[30px] font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
            {stats.sprintTotalDays}-Day Exam Sprint
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)]">
            {stats.phaseName} · Day {stats.activeDay} of {stats.sprintTotalDays} ·{' '}
            <span className="font-mono tabular-nums">{stats.examPacing.daysLeft}</span> days to exam
          </p>
        </div>

        {/* Traveling-Lens 3-Way View Switcher */}
        <div className="shrink-0">
          <GlassTabs
            aria-label="Exam sprint view mode"
            size="sm"
            value={tab}
            onValueChange={(next) => {
              haptic();
              setTab(next);
            }}
            options={JOURNEY_TABS}
          />
        </div>
      </div>

      {/* Balanced 2-Column Workspace Layout matching Today */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left Summary Rail */}
        <aside className="lg:sticky lg:top-24 space-y-5 min-w-0">
          {/* Adaptive Exam Pacing Card */}
          <div className="rounded-[28px] border border-[#0F6FFF]/25 bg-gradient-to-br from-[#0F6FFF]/[0.11] via-[var(--surface-panel)]/90 to-[var(--surface-panel)]/90 backdrop-blur-xl p-5 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-[#0F6FFF]/15 text-[#0F6FFF] dark:text-[#6db5ff]">
                <Compass className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                    {stats.examPacing.phaseTitle}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#0F6FFF] dark:text-[#6db5ff]">
                    {stats.examPacing.daysLeft}d left
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {stats.examPacing.phaseAdvice}
                </p>
              </div>
            </div>
          </div>

          {/* Hero Metrics + Spring Progress Card */}
          <div className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 space-y-5 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)]">
            <div className="grid grid-cols-3 gap-3 divide-x divide-current/10">
              <div className="pr-2">
                <div className="text-[11px] text-[var(--ink-secondary)]">Completed</div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums inline-flex items-baseline gap-0.5 text-[var(--ink-primary)]">
                  <NumberFlow value={stats.completedDays} />
                  <span className="font-mono text-xs font-normal text-[var(--ink-muted)]">
                    /{stats.sprintTotalDays}
                  </span>
                </div>
              </div>
              <div className="px-3">
                <div className="text-[11px] text-[var(--ink-secondary)]">Total XP</div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums inline-flex items-baseline gap-1 text-[var(--ink-primary)]">
                  <NumberFlow value={xp} />
                  <span className="text-[11px] font-semibold text-[#f59e0b]">
                    {multiplier > 1 ? `${multiplier}x` : 'XP'}
                  </span>
                </div>
              </div>
              <div className="pl-3">
                <div className="text-[11px] text-[var(--ink-secondary)]">Consistency</div>
                <div className="mt-1 font-display text-xl font-bold tabular-nums inline-flex items-baseline text-[var(--ink-primary)]">
                  <NumberFlow value={stats.consistencyPercent} />
                  <span className="text-xs font-semibold text-[var(--ink-muted)] ml-0.5">%</span>
                </div>
              </div>
            </div>

            <ProgressBar
              value={stats.completedDays + stats.savedDays}
              max={stats.sprintTotalDays}
              label={`${stats.completedDays + stats.savedDays} of ${stats.sprintTotalDays} sprint days logged`}
              completeLabel={`${stats.sprintTotalDays}-Day Exam Sprint Conquered!`}
            />

            {/* Current Rank + Badges Micro-Summary */}
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
              <div>
                <div className="text-[11px] text-[var(--ink-muted)]">Current rank</div>
                <div className="mt-0.5 font-semibold text-[var(--ink-primary)] truncate">
                  Lv. {levelProgress.current.level} · {levelProgress.current.name}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--ink-muted)]">Badges earned</div>
                <div className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                  {unlockedSet.size} / {BADGES.length}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Primary Interactive Stage */}
        <div className="rounded-[28px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]/90 backdrop-blur-xl p-5 sm:p-6 shadow-[0_8px_28px_rgb(0_0_0/0.04)] dark:shadow-[0_12px_36px_rgb(0_0_0/0.28)] min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            {tab === 'map' && (
              <motion.div
                key="map-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-5"
              >
                {/* Interactive Adaptive Day Matrix */}
                <div
                  className="grid grid-cols-7 sm:grid-cols-10 gap-2"
                  role="grid"
                  aria-label={`${stats.sprintTotalDays}-day progress grid`}
                >
                  {Array.from({ length: stats.sprintTotalDays }, (_, i) => {
                    const d = i + 1;
                    const status = historyMap.get(d);
                    const isToday = d === stats.activeDay;
                    const isPastMissed = !status && d < stats.activeDay;
                    const isSelected = d === clampedSelected;
                    const isMilestone = d % 14 === 0 || d === stats.sprintTotalDays;

                    let cellClass =
                      'bg-current/[0.05] hover:bg-current/[0.11] opacity-75';
                    if (status === 'done') {
                      cellClass =
                        'bg-[#30d158] text-[#052210] font-semibold opacity-100 shadow-[0_2px_10px_rgba(48,209,88,0.28)]';
                    } else if (status === 'saved') {
                      cellClass =
                        'bg-[#f59e0b] text-[#2e1500] font-semibold opacity-100';
                    } else if (isToday) {
                      cellClass =
                        'ring-2 ring-[#0F6FFF] dark:ring-[#2E85FF] bg-[#0F6FFF]/15 text-[#0F6FFF] dark:text-[#6db5ff] font-bold opacity-100';
                    } else if (isPastMissed) {
                      cellClass =
                        'border border-dashed border-current/20 bg-transparent opacity-45';
                    }

                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          haptic();
                          setSelectedDay(d);
                        }}
                        aria-label={`Day ${d}${status ? `, ${status}` : isToday ? ', today' : ''}`}
                        aria-pressed={isSelected}
                        className={`relative aspect-square rounded-xl font-mono text-xs tabular-nums flex items-center justify-center transition-transform duration-150 active:scale-92 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${cellClass} ${
                          isSelected ? 'scale-[1.06] ring-2 ring-current/60 z-10' : ''
                        }`}
                      >
                        <span>{d}</span>
                        {isMilestone && !status && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1.5 size-1 rounded-full bg-[#f59e0b]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Live Selected Day Inspector */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span className="font-mono tabular-nums">Day {selectedInfo.day}</span>
                      <span aria-hidden="true" className="opacity-35">
                        ·
                      </span>
                      <span className={statusTone}>{selectedInfo.badgeLabel}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      {selectedInfo.summary}
                    </p>
                  </div>
                  {selectedInfo.isMilestone && (
                    <Shield className="size-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
                  )}
                </div>

                {/* Clean Legend */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[var(--ink-secondary)] px-0.5">
                  <div className="flex flex-wrap items-center gap-4">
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
                      <span className="size-1.5 rounded-full bg-[#f59e0b] inline-block" />
                      Milestone
                    </span>
                  </div>
                  <span className="font-mono tabular-nums">
                    {stats.remainingDays}d left in sprint
                  </span>
                </div>
              </motion.div>
            )}

            {tab === 'levels' && (
              <motion.div
                key="levels-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2.5 rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3 text-xs text-[var(--ink-secondary)]">
                  <Sparkles className="size-4 text-[#0F6FFF] shrink-0" />
                  <span>
                    Earn <strong className="text-[var(--ink-primary)]">+25 XP</strong> per Study task,{' '}
                    <strong className="text-[var(--ink-primary)]">+20 XP</strong> others, and{' '}
                    <strong className="text-[var(--ink-primary)]">+100 XP</strong> for clearing a full day.
                  </span>
                </div>

                <div className="space-y-2.5">
                  {LEVELS.map((l, idx) => {
                    const isCurrent = l.level === levelProgress.current.level;
                    const unlocked = xp >= l.minXp;
                    const nextMin = LEVELS[idx + 1]?.minXp ?? l.minXp;
                    const span = Math.max(1, nextMin - l.minXp);
                    const pct = isCurrent
                      ? levelProgress.next
                        ? Math.max(6, Math.min(100, Math.round(((xp - l.minXp) / span) * 100)))
                        : 100
                      : unlocked
                      ? 100
                      : 0;

                    return (
                      <div
                        key={l.level}
                        className={`rounded-2xl border px-4 py-3.5 transition-colors ${
                          isCurrent
                            ? 'border-[#0F6FFF]/40 bg-[#0F6FFF]/[0.10]'
                            : 'border-current/10 bg-current/[0.03]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold font-mono tabular-nums ${
                                unlocked
                                  ? isCurrent
                                    ? 'bg-[#0F6FFF] text-white'
                                    : 'bg-[#30d158]/20 text-[#30d158]'
                                  : 'bg-current/8 opacity-55'
                              }`}
                            >
                              {unlocked && !isCurrent ? (
                                <Check className="size-4 stroke-[2.75]" />
                              ) : isCurrent ? (
                                <Flame className="size-4" />
                              ) : l.level === LEVELS.length ? (
                                <Trophy className="size-4" />
                              ) : (
                                l.level
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">
                                Level {l.level} · {l.name}
                              </div>
                              <div className="text-xs text-[var(--ink-secondary)] truncate">
                                {isCurrent
                                  ? l.tagline
                                  : unlocked
                                  ? 'Unlocked'
                                  : `${Math.max(0, l.minXp - xp).toLocaleString()} XP needed`}
                              </div>
                            </div>
                          </div>

                          <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)] shrink-0">
                            {l.range}
                          </span>
                        </div>

                        {isCurrent && (
                          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#0F6FFF] to-[#30d158] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {tab === 'badges' && (
              <motion.div
                key="badges-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="text-[var(--ink-secondary)]">
                    Earned milestones stay permanently in your trophy case
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {unlockedSet.size}/{BADGES.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BADGES.map((badge) => {
                    const isUnlocked = unlockedSet.has(badge.id);
                    const progressText = getBadgeProgressLabel(badge.id);

                    return (
                      <div
                        key={badge.id}
                        className={`relative flex items-start gap-3 rounded-2xl border p-4 transition-all ${
                          isUnlocked
                            ? 'border-current/15 bg-current/[0.06] shadow-[0_4px_16px_rgb(0_0_0/0.06)]'
                            : 'border-current/8 bg-current/[0.02] opacity-75'
                        }`}
                      >
                        <div
                          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: isUnlocked
                              ? `${badge.accent}24`
                              : 'rgba(128,128,128,0.12)',
                            color: isUnlocked ? badge.accent : 'currentColor',
                          }}
                        >
                          {isUnlocked ? (
                            <Award className="size-5" />
                          ) : (
                            <Lock className="size-4 opacity-50" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold truncate">
                              {badge.name}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-semibold shrink-0 ${
                                isUnlocked ? 'text-[#30d158]' : 'text-[var(--ink-muted)]'
                              }`}
                            >
                              {isUnlocked ? 'Unlocked' : progressText}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-snug">
                            {badge.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
