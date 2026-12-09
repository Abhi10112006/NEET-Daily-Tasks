import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Award, Check, Flame, Shield, X } from 'lucide-react';
import type { DayHistory } from '@/types/task';
import { LEVELS, getCurrentLevel, haptic } from '@/utils/config';
import { computeJourneyStats, getDayInspectorInfo } from '@/utils/journey';
import { ProgressBar } from '@/components/interior/progress-bar';
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassTabs,
  type GlassTabOption,
} from '@/components/liquid-glass';

type JourneyTab = 'map' | 'levels';

const JOURNEY_TABS: readonly GlassTabOption<JourneyTab>[] = [
  { value: 'map', label: '100-Day Map' },
  { value: 'levels', label: '7 Levels' },
];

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
  const [tab, setTab] = useState<JourneyTab>('map');
  const [selectedDay, setSelectedDay] = useState<number>(() => Math.max(1, Math.min(100, dayNumber)));

  const historyMap = useMemo(() => {
    const map = new Map<number, DayHistory['status']>();
    history.forEach((h) => map.set(h.dayNumber, h.status));
    return map;
  }, [history]);

  const stats = useMemo(() => computeJourneyStats(dayNumber, history), [dayNumber, history]);
  const currentLvl = getCurrentLevel(streak);
  const clampedSelected = Math.max(1, Math.min(100, selectedDay));
  const selectedInfo = getDayInspectorInfo(
    clampedSelected,
    stats.activeDay,
    historyMap.get(clampedSelected)
  );

  const statusTone =
    selectedInfo.status === 'done'
      ? 'text-[#30d158]'
      : selectedInfo.status === 'saved'
      ? 'text-[#f59e0b]'
      : selectedInfo.status === 'today'
      ? 'text-[#0F6FFF] dark:text-[#5aa9ff]'
      : 'opacity-70';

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
        className="!w-[min(37rem,calc(100%-2rem))] !rounded-[28px] !p-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight">
              100-Day Sprint
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-0.5 text-xs">
              {stats.phaseName} · Day {stats.activeDay} of 100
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

        {/* Scrollable Content */}
        <div data-overlay-scroll="" className="min-h-0 flex-1 overflow-y-auto pr-1 -mr-1 space-y-5 pt-1">
          {/* Hero Metrics Strip + Spring Progress Bar */}
          <div className="rounded-2xl border border-current/10 bg-current/[0.04] p-4 space-y-4">
            <div className="grid grid-cols-3 gap-3 divide-x divide-current/10">
              <div className="pr-2">
                <div className="text-[11px] opacity-65">Completed</div>
                <div className="mt-0.5 font-display text-xl font-bold tabular-nums inline-flex items-baseline gap-1">
                  <NumberFlow value={stats.completedDays} />
                  <span className="font-mono text-xs font-normal opacity-55">/100</span>
                </div>
              </div>
              <div className="px-3">
                <div className="text-[11px] opacity-65">Active streak</div>
                <div className="mt-0.5 font-display text-xl font-bold tabular-nums inline-flex items-baseline gap-1">
                  <NumberFlow value={streak} />
                  <span className="text-xs font-normal opacity-55">days</span>
                </div>
              </div>
              <div className="pl-3">
                <div className="text-[11px] opacity-65">Consistency</div>
                <div className="mt-0.5 font-display text-xl font-bold tabular-nums inline-flex items-baseline">
                  <NumberFlow value={stats.consistencyPercent} />
                  <span className="text-xs font-semibold opacity-65 ml-0.5">%</span>
                </div>
              </div>
            </div>

            <ProgressBar
              value={stats.completedDays + stats.savedDays}
              max={100}
              label={`${stats.completedDays + stats.savedDays} of 100 days logged`}
              completeLabel="100-Day NEET Sprint Completed!"
            />
          </div>

          {/* Traveling-Lens View Switcher */}
          <div className="flex justify-center">
            <GlassTabs
              aria-label="100-day view mode"
              size="sm"
              value={tab}
              onValueChange={(next) => {
                haptic();
                setTab(next);
              }}
              options={JOURNEY_TABS}
            />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {tab === 'map' ? (
              <motion.div
                key="map-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-4"
              >
                {/* Interactive 10x10 Day Matrix */}
                <div
                  className="grid grid-cols-10 gap-1.5"
                  role="grid"
                  aria-label="100-day progress grid"
                >
                  {Array.from({ length: 100 }, (_, i) => {
                    const d = i + 1;
                    const status = historyMap.get(d);
                    const isToday = d === stats.activeDay;
                    const isPastMissed = !status && d < stats.activeDay;
                    const isSelected = d === clampedSelected;
                    const isMilestone = d % 14 === 0 || d === 100;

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
                        className={`relative aspect-square rounded-[10px] font-mono text-[10px] sm:text-[11px] tabular-nums flex items-center justify-center transition-transform duration-150 active:scale-92 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${cellClass} ${
                          isSelected ? 'scale-[1.06] ring-2 ring-current/60 z-10' : ''
                        }`}
                      >
                        <span>{d}</span>
                        {isMilestone && !status && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 size-1 rounded-full bg-[#f59e0b]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Live Selected Day Inspector */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span className="font-mono tabular-nums">Day {selectedInfo.day}</span>
                      <span aria-hidden="true" className="opacity-35">·</span>
                      <span className={statusTone}>{selectedInfo.badgeLabel}</span>
                    </div>
                    <p className="mt-0.5 text-xs opacity-70 truncate sm:whitespace-normal">
                      {selectedInfo.summary}
                    </p>
                  </div>
                  {selectedInfo.isMilestone && (
                    <Shield className="size-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
                  )}
                </div>

                {/* Clean Legend */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] opacity-70 px-0.5">
                  <div className="flex flex-wrap items-center gap-3.5">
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
                      Shield day
                    </span>
                  </div>
                  <span className="font-mono tabular-nums">{stats.remainingDays}d left</span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="levels-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-2.5"
              >
                {LEVELS.map((l, idx) => {
                  const isCurrent = l.level === currentLvl.level;
                  const unlocked = streak >= l.minDay;
                  const nextMin = LEVELS[idx + 1]?.minDay ?? 100;
                  const span = Math.max(1, nextMin - l.minDay);
                  const pct = isCurrent
                    ? Math.max(0, Math.min(100, Math.round(((streak - l.minDay) / span) * 100)))
                    : unlocked
                    ? 100
                    : 0;

                  return (
                    <div
                      key={l.level}
                      className={`rounded-2xl border px-4 py-3 transition-colors ${
                        isCurrent
                          ? 'border-[#0F6FFF]/40 bg-[#0F6FFF]/[0.10]'
                          : 'border-current/10 bg-current/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold font-mono tabular-nums ${
                              unlocked
                                ? isCurrent
                                  ? 'bg-[#0F6FFF] text-white'
                                  : 'bg-[#30d158]/20 text-[#30d158]'
                                : 'bg-current/8 opacity-55'
                            }`}
                          >
                            {unlocked && !isCurrent ? (
                              <Check className="size-3.5 stroke-[2.75]" />
                            ) : isCurrent ? (
                              <Flame className="size-3.5" />
                            ) : l.level === 7 ? (
                              <Award className="size-3.5" />
                            ) : (
                              l.level
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              Level {l.level} · {l.name}
                            </div>
                            <div className="text-[11px] opacity-60">
                              {isCurrent
                                ? 'Current tier'
                                : unlocked
                                ? 'Unlocked'
                                : `${Math.max(0, l.minDay - streak)} more streak days`}
                            </div>
                          </div>
                        </div>

                        <span className="font-mono text-[11px] tabular-nums opacity-70 shrink-0">
                          {l.range}
                        </span>
                      </div>

                      {isCurrent && (
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                          <div
                            className="h-full rounded-full bg-[#0F6FFF] dark:bg-[#2E85FF] transition-all duration-300"
                            style={{ width: `${Math.max(6, pct)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
};
