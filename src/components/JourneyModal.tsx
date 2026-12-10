import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import {
  Check,
  Compass,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { BadgeInfo, DayHistory, LevelInfo, RarityTier } from '@/types/task';
import {
  BADGES,
  LEVELS,
  RARITY_META,
  getBadgesByPriority,
  getHighestPrestigeBadge,
  getLevelProgress,
  getStreakMultiplier,
  haptic,
} from '@/utils/config';
import { computeJourneyStats, getDayInspectorInfo } from '@/utils/journey';
import { ProgressBar } from '@/components/interior/progress-bar';
import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass';
import {
  EmblemArt,
  EmblemInspectModal,
  type EmblemInspectPayload,
} from '@/components/EmblemArt';

type JourneyTab = 'map' | 'levels' | 'badges';
type SortOrder = 'prestige' | 'journey';

const JOURNEY_TABS: readonly GlassTabOption<JourneyTab>[] = [
  { value: 'map', label: 'Sprint Map' },
  { value: 'levels', label: '8 Levels' },
  { value: 'badges', label: 'Badges' },
];

function getTierCardClass(rarity: RarityTier, highlighted: boolean): string {
  if (highlighted) {
    return 'border-[#0F6FFF]/45 bg-[#0F6FFF]/[0.10] shadow-[0_6px_22px_rgba(15,111,255,0.12)]';
  }
  switch (rarity) {
    case 'mythic':
      return 'border-emerald-400/35 bg-gradient-to-br from-emerald-500/[0.09] via-amber-500/[0.05] to-transparent shadow-[0_10px_30px_rgba(16,185,129,0.09)]';
    case 'legendary':
      return 'border-amber-400/35 bg-gradient-to-br from-amber-500/[0.09] via-rose-500/[0.04] to-transparent shadow-[0_8px_26px_rgba(234,179,8,0.09)]';
    case 'epic':
      return 'border-purple-400/25 bg-gradient-to-br from-purple-500/[0.06] via-cyan-500/[0.03] to-transparent';
    case 'rare':
      return 'border-sky-400/20 bg-sky-500/[0.035]';
    case 'uncommon':
      return 'border-amber-500/18 bg-amber-500/[0.025]';
    default:
      return 'border-current/10 bg-current/[0.03]';
  }
}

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
  const [levelSort, setLevelSort] = useState<SortOrder>('prestige');
  const [badgeSort, setBadgeSort] = useState<SortOrder>('prestige');
  const [inspected, setInspected] = useState<EmblemInspectPayload | null>(null);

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
  const topBadge = useMemo(
    () => getHighestPrestigeBadge(unlockedBadgeIds),
    [unlockedBadgeIds]
  );
  const mythicTargetBadge = BADGES[BADGES.length - 1];

  const orderedLevels = useMemo(() => {
    if (levelSort === 'prestige') {
      return [...LEVELS].sort((a, b) => b.level - a.level);
    }
    return LEVELS;
  }, [levelSort]);

  const orderedBadges = useMemo(
    () => getBadgesByPriority(badgeSort),
    [badgeSort]
  );

  const pinnacleBadges = useMemo(
    () => orderedBadges.filter((b) => b.rarity === 'mythic' || b.rarity === 'legendary'),
    [orderedBadges]
  );

  const standardBadges = useMemo(
    () => orderedBadges.filter((b) => b.rarity !== 'mythic' && b.rarity !== 'legendary'),
    [orderedBadges]
  );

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

  const openLevelInspect = (lvl: LevelInfo) => {
    const unlocked = xp >= lvl.minXp;
    haptic();
    setInspected({
      kind: 'level',
      name: `Level ${lvl.level} · ${lvl.name}`,
      subtitle: lvl.tagline,
      requirement: lvl.minXp === 0 ? 'Starting rank' : `Reach ${lvl.minXp.toLocaleString()} XP`,
      progressLabel: unlocked
        ? `${lvl.range} reached`
        : `${Math.max(0, lvl.minXp - xp).toLocaleString()} XP left`,
      rarity: lvl.rarity,
      emblemSrc: lvl.emblemSrc,
      unlocked,
      accent: lvl.accent,
    });
  };

  const openBadgeInspect = (badge: BadgeInfo) => {
    const unlocked = unlockedSet.has(badge.id);
    haptic();
    setInspected({
      kind: 'badge',
      name: badge.name,
      subtitle: badge.description,
      requirement: badge.description,
      progressLabel: unlocked ? 'Earned' : getBadgeProgressLabel(badge.id),
      rarity: badge.rarity,
      emblemSrc: badge.emblemSrc,
      unlocked,
      accent: badge.accent,
    });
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

            {/* Current Rank + Top Badge Emblem Showcase */}
            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => openLevelInspect(levelProgress.current)}
                className="flex items-center gap-3 rounded-2xl border border-current/8 bg-current/[0.03] px-3 py-2.5 text-left transition-colors hover:bg-current/[0.06] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
              >
                <EmblemArt
                  src={levelProgress.current.emblemSrc}
                  alt={`Level ${levelProgress.current.level} ${levelProgress.current.name} emblem`}
                  rarity={levelProgress.current.rarity}
                  size="md"
                  unlocked
                  priority
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                    <span>Current rank</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${RARITY_META[levelProgress.current.rarity].textClass}`}>
                      {RARITY_META[levelProgress.current.rarity].label}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-[var(--ink-primary)] truncate">
                    Lv. {levelProgress.current.level} · {levelProgress.current.name}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openBadgeInspect(topBadge ?? mythicTargetBadge)}
                className="flex items-center gap-3 rounded-2xl border border-current/8 bg-current/[0.03] px-3 py-2.5 text-left transition-colors hover:bg-current/[0.06] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
              >
                <EmblemArt
                  src={(topBadge ?? mythicTargetBadge).emblemSrc}
                  alt={
                    topBadge
                      ? `${topBadge.name} badge emblem`
                      : `${mythicTargetBadge.name} mythic target emblem`
                  }
                  rarity={(topBadge ?? mythicTargetBadge).rarity}
                  size="md"
                  unlocked={Boolean(topBadge)}
                  priority
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                    <span>{topBadge ? 'Highest prestige badge' : 'Ultimate milestone'}</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                      {unlockedSet.size}/{BADGES.length}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-[var(--ink-primary)] truncate">
                    {(topBadge ?? mythicTargetBadge).name}
                  </div>
                </div>
              </button>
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
                className="space-y-4"
              >
                {/* Header Row: XP Rules + Prestige Priority Sort Toggle */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                    <Sparkles className="size-3.5 text-[#0F6FFF] shrink-0" />
                    <span>
                      <strong className="text-[var(--ink-primary)]">+25 XP</strong> Study ·{' '}
                      <strong className="text-[var(--ink-primary)]">+20 XP</strong> Others ·{' '}
                      <strong className="text-[var(--ink-primary)]">+100 XP</strong> Full Day
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Sort levels"
                    className="inline-flex self-start sm:self-auto items-center gap-1 rounded-xl bg-current/[0.06] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        setLevelSort('prestige');
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        levelSort === 'prestige'
                          ? 'bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Prestige First
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        setLevelSort('journey');
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        levelSort === 'journey'
                          ? 'bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Lv 1 → 8
                    </button>
                  </div>
                </div>

                {/* Escalating Tiered Level Cards (Tap any rank to inspect high-res emblem) */}
                <div className="space-y-3">
                  {orderedLevels.map((l) => {
                    const isCurrent = l.level === levelProgress.current.level;
                    const unlocked = xp >= l.minXp;
                    const nextLevelObj = LEVELS.find((item) => item.level === l.level + 1);
                    const span = nextLevelObj
                      ? Math.max(1, nextLevelObj.minXp - l.minXp)
                      : 1;
                    const pct = isCurrent
                      ? nextLevelObj
                        ? Math.max(6, Math.min(100, Math.round(((xp - l.minXp) / span) * 100)))
                        : 100
                      : unlocked
                      ? 100
                      : 0;
                    const isApex = l.rarity === 'mythic';
                    const isHighTier = l.rarity === 'legendary' || l.rarity === 'epic';
                    const emblemSize = isApex ? 'xl' : isHighTier ? 'lg' : 'md';

                    return (
                      <button
                        key={l.level}
                        type="button"
                        onClick={() => openLevelInspect(l)}
                        aria-label={`Inspect Level ${l.level} ${l.name} (${RARITY_META[l.rarity].label})`}
                        className={`group w-full text-left rounded-[22px] border transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${
                          isApex ? 'p-4 sm:p-5' : 'px-4 py-3.5'
                        } ${getTierCardClass(l.rarity, isCurrent)}`}
                      >
                        <div className="flex items-center justify-between gap-3.5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <EmblemArt
                              src={l.emblemSrc}
                              alt={`Level ${l.level} ${l.name} emblem`}
                              rarity={l.rarity}
                              size={emblemSize}
                              unlocked={unlocked}
                              priority={isApex || isHighTier || isCurrent}
                              className="transition-transform duration-200 group-hover:scale-105"
                            />

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold">
                                <span className={RARITY_META[l.rarity].textClass}>
                                  {RARITY_META[l.rarity].label}
                                </span>
                                <span aria-hidden="true" className="opacity-35">
                                  ·
                                </span>
                                <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                                  Level {l.level}
                                </span>
                                {isCurrent && (
                                  <>
                                    <span aria-hidden="true" className="opacity-35">
                                      ·
                                    </span>
                                    <span className="text-[#0F6FFF] dark:text-[#6db5ff]">
                                      Current Rank
                                    </span>
                                  </>
                                )}
                                {unlocked && !isCurrent && (
                                  <>
                                    <span aria-hidden="true" className="opacity-35">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 text-[#30d158]">
                                      <Check className="size-3 stroke-[2.75]" />
                                      Earned
                                    </span>
                                  </>
                                )}
                              </div>

                              <div
                                className={`mt-0.5 font-display font-bold tracking-tight text-[var(--ink-primary)] truncate ${
                                  isApex ? 'text-base sm:text-lg' : 'text-sm'
                                }`}
                              >
                                {l.name}
                              </div>

                              <div className="mt-0.5 text-xs text-[var(--ink-secondary)] line-clamp-1">
                                {isCurrent || isApex
                                  ? l.tagline
                                  : unlocked
                                  ? l.tagline
                                  : `${Math.max(0, l.minXp - xp).toLocaleString()} XP needed`}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-mono text-xs font-semibold tabular-nums text-[var(--ink-primary)]">
                              {l.range}
                            </div>
                            {!unlocked && (
                              <div className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--ink-muted)]">
                                -{Math.max(0, l.minXp - xp).toLocaleString()} XP
                              </div>
                            )}
                          </div>
                        </div>

                        {isCurrent && (
                          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#0F6FFF] to-[#30d158] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </button>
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
                className="space-y-5"
              >
                {/* Header Row: Earned Count + Prestige Priority Toggle */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                    <span>Tap any emblem to inspect · Hardest milestones featured first</span>
                    <span aria-hidden="true" className="opacity-35">·</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                      {unlockedSet.size}/{BADGES.length}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Sort badges"
                    className="inline-flex self-start sm:self-auto items-center gap-1 rounded-xl bg-current/[0.06] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        setBadgeSort('prestige');
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        badgeSort === 'prestige'
                          ? 'bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Prestige First
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        setBadgeSort('journey');
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        badgeSort === 'journey'
                          ? 'bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      Journey Order
                    </button>
                  </div>
                </div>

                {/* Pinnacle Showcase (Mythic & Legendary prioritized in Prestige mode) */}
                {badgeSort === 'prestige' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-0.5 text-xs">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Pinnacle Milestones
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        Mythic &amp; Legendary
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {pinnacleBadges.map((badge) => {
                        const isUnlocked = unlockedSet.has(badge.id);
                        const progressText = getBadgeProgressLabel(badge.id);

                        return (
                          <button
                            key={badge.id}
                            type="button"
                            onClick={() => openBadgeInspect(badge)}
                            aria-label={`Inspect ${badge.name} (${RARITY_META[badge.rarity].label} badge)`}
                            className={`group relative flex items-center gap-4 rounded-[24px] border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${getTierCardClass(
                              badge.rarity,
                              false
                            )}`}
                          >
                            <EmblemArt
                              src={badge.emblemSrc}
                              alt={`${badge.name} ${RARITY_META[badge.rarity].label} badge`}
                              rarity={badge.rarity}
                              size="xl"
                              unlocked={isUnlocked}
                              priority
                              className="transition-transform duration-200 group-hover:scale-105"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                                <span className={RARITY_META[badge.rarity].textClass}>
                                  {RARITY_META[badge.rarity].label}
                                </span>
                                <span
                                  className={`font-mono tabular-nums shrink-0 ${
                                    isUnlocked ? 'text-[#30d158]' : 'text-[var(--ink-muted)]'
                                  }`}
                                >
                                  {isUnlocked ? 'Unlocked' : progressText}
                                </span>
                              </div>
                              <div className="mt-1 font-display text-[15px] font-bold tracking-tight text-[var(--ink-primary)] truncate">
                                {badge.name}
                              </div>
                              <p className="mt-1 text-xs text-[var(--ink-secondary)] leading-snug">
                                {badge.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Main Trophy Collection Grid */}
                <div className="space-y-2.5">
                  {badgeSort === 'prestige' && (
                    <div className="flex items-center justify-between px-0.5 text-xs pt-1">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Mastery &amp; Streak Honors
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        Epic → Starter
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(badgeSort === 'prestige' ? standardBadges : orderedBadges).map((badge) => {
                      const isUnlocked = unlockedSet.has(badge.id);
                      const progressText = getBadgeProgressLabel(badge.id);

                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => openBadgeInspect(badge)}
                          aria-label={`Inspect ${badge.name} (${RARITY_META[badge.rarity].label} badge)`}
                          className={`group relative flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${getTierCardClass(
                            badge.rarity,
                            false
                          )} ${isUnlocked ? '' : 'opacity-90 hover:opacity-100'}`}
                        >
                          <EmblemArt
                            src={badge.emblemSrc}
                            alt={`${badge.name} ${RARITY_META[badge.rarity].label} badge`}
                            rarity={badge.rarity}
                            size="lg"
                            unlocked={isUnlocked}
                            priority={badge.rarity === 'epic' || badge.rarity === 'mythic' || badge.rarity === 'legendary'}
                            className="transition-transform duration-200 group-hover:scale-105"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                              <span className={RARITY_META[badge.rarity].textClass}>
                                {RARITY_META[badge.rarity].label}
                              </span>
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  isUnlocked ? 'text-[#30d158]' : 'text-[var(--ink-muted)]'
                                }`}
                              >
                                {isUnlocked ? 'Unlocked' : progressText}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-bold text-[var(--ink-primary)] truncate">
                              {badge.name}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] leading-snug line-clamp-2">
                              {badge.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Full-Resolution Emblem Showcase Lightbox */}
      <EmblemInspectModal
        item={inspected}
        onClose={() => setInspected(null)}
      />
    </section>
  );
};
