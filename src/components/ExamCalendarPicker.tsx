import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
} from 'lucide-react';
import {
  addDaysToDateKey,
  computeDaysUntilExam,
  computeExamPacing,
  formatFullDate,
  haptic,
} from '@/utils/config';

interface ExamCalendarPickerProps {
  studyDateKey: string;
  value: string;
  onChange: (dateKey: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parseYMD(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return { year: 2027, month: 4, day: 2 };
  }
  return { year: y, month: m - 1, day: d };
}

function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const ExamCalendarPicker: React.FC<ExamCalendarPickerProps> = ({
  studyDateKey,
  value,
  onChange,
}) => {
  const selectedParsed = useMemo(() => parseYMD(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedParsed.year);
  const [viewMonth, setViewMonth] = useState(selectedParsed.month);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  const daysLeft = useMemo(
    () => computeDaysUntilExam(studyDateKey, value),
    [studyDateKey, value]
  );
  const pacing = useMemo(
    () => computeExamPacing(studyDateKey, value, 1),
    [studyDateKey, value]
  );

  const presets = useMemo(() => {
    const candidates: { label: string; dateKey: string }[] = [
      { label: '+30d', dateKey: addDaysToDateKey(studyDateKey, 30) },
      { label: '+100d', dateKey: addDaysToDateKey(studyDateKey, 100) },
    ];
    if ('2026-05-03' >= studyDateKey) {
      candidates.push({ label: 'NEET 2026', dateKey: '2026-05-03' });
    }
    if ('2027-05-02' >= studyDateKey) {
      candidates.push({ label: 'NEET 2027', dateKey: '2027-05-02' });
    } else if ('2028-05-07' >= studyDateKey) {
      candidates.push({ label: 'NEET 2028', dateKey: '2028-05-07' });
    }
    return candidates;
  }, [studyDateKey]);

  const calendarCells = useMemo(() => {
    const firstDow = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const handleToggle = () => {
    haptic();
    if (!open) {
      const parsed = parseYMD(value);
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
    setOpen((prev) => !prev);
  };

  const shiftMonth = (delta: number) => {
    haptic();
    setSlideDir(delta >= 0 ? 1 : -1);
    const total = viewYear * 12 + viewMonth + delta;
    const nextYear = Math.floor(total / 12);
    const nextMonth = ((total % 12) + 12) % 12;
    if (nextYear < 2024 || nextYear > 2035) return;
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const shiftYear = (delta: number) => {
    haptic();
    setSlideDir(delta >= 0 ? 1 : -1);
    const nextYear = viewYear + delta;
    if (nextYear < 2024 || nextYear > 2035) return;
    setViewYear(nextYear);
  };

  const selectDate = (dateKey: string) => {
    if (dateKey < studyDateKey) return;
    haptic();
    onChange(dateKey);
    const parsed = parseYMD(dateKey);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
  };

  return (
    <div className="space-y-2">
      {/* Trigger Row */}
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label="Choose target exam date"
        className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-current/12 bg-current/[0.04] px-3.5 py-3 text-left transition-all duration-150 hover:border-current/22 hover:bg-current/[0.07] active:scale-[0.99] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0F6FFF]/12 text-[#0F6FFF] dark:bg-[#2E85FF]/20 dark:text-[#6db5ff]">
            <CalendarIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold truncate">
              {formatFullDate(value)}
            </div>
            <div className="text-[11px] opacity-65 truncate">
              {pacing.phaseTitle}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-lg bg-[#0F6FFF]/12 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#0F6FFF] dark:bg-[#2E85FF]/20 dark:text-[#7ac0ff]">
            <NumberFlow value={daysLeft} />d
          </span>
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="opacity-60"
          >
            <ChevronDown className="size-4" />
          </motion.span>
        </div>
      </button>

      {/* Expandable Interactive Calendar */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="exam-calendar-panel"
            initial={{ opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -6 }}
            transition={{
              height: { type: 'spring', stiffness: 360, damping: 32 },
              opacity: { duration: 0.18 },
              y: { duration: 0.2 },
            }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-current/12 bg-current/[0.04] p-3.5 space-y-3">
              {/* Quick Target Presets */}
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick exam date presets">
                {presets.map((preset) => {
                  const active = preset.dateKey === value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => selectDate(preset.dateKey)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${
                        active
                          ? 'bg-[#0F6FFF] text-white shadow-[0_4px_12px_rgba(15,111,255,0.32)]'
                          : 'bg-current/[0.06] hover:bg-current/[0.12] opacity-85'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Month & Year Navigation */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => shiftYear(-1)}
                    aria-label="Previous year"
                    className="inline-flex size-7 items-center justify-center rounded-lg hover:bg-current/10 transition-colors cursor-pointer opacity-70 hover:opacity-100"
                  >
                    <ChevronsLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="inline-flex size-7 items-center justify-center rounded-lg hover:bg-current/10 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                </div>

                <div className="font-display text-xs font-bold tracking-tight tabular-nums">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="inline-flex size-7 items-center justify-center rounded-lg hover:bg-current/10 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftYear(1)}
                    aria-label="Next year"
                    className="inline-flex size-7 items-center justify-center rounded-lg hover:bg-current/10 transition-colors cursor-pointer opacity-70 hover:opacity-100"
                  >
                    <ChevronsRight className="size-3.5" />
                  </button>
                </div>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="text-[10px] font-semibold uppercase tracking-wider opacity-45 py-0.5"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Animated Days Grid */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${viewYear}-${viewMonth}`}
                  initial={{ opacity: 0, x: slideDir * 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: slideDir * -14 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-7 gap-1"
                  role="grid"
                  aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear}`}
                >
                  {calendarCells.map((dayNum, idx) => {
                    if (dayNum === null) {
                      return <div key={`empty-${idx}`} className="h-8" aria-hidden="true" />;
                    }
                    const key = toDateKey(viewYear, viewMonth, dayNum);
                    const isPast = key < studyDateKey;
                    const isToday = key === studyDateKey;
                    const isSelected = key === value;

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isPast}
                        onClick={() => selectDate(key)}
                        aria-label={formatFullDate(key)}
                        aria-pressed={isSelected}
                        className={`relative flex h-8 items-center justify-center rounded-xl font-mono text-xs tabular-nums transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${
                          isSelected
                            ? 'bg-[#0F6FFF] text-white font-bold shadow-[0_4px_12px_rgba(15,111,255,0.35)] scale-[1.03] cursor-pointer'
                            : isPast
                            ? 'opacity-25 cursor-not-allowed'
                            : isToday
                            ? 'ring-1.5 ring-[#0F6FFF]/70 bg-[#0F6FFF]/10 font-semibold text-[#0F6FFF] dark:text-[#6db5ff] cursor-pointer hover:bg-[#0F6FFF]/18'
                            : 'hover:bg-current/10 active:scale-92 cursor-pointer'
                        }`}
                      >
                        <span>{dayNum}</span>
                        {isToday && !isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 size-1 rounded-full bg-[#0F6FFF]"
                          />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>

              {/* Adaptive Pacing Summary Footer */}
              <div className="flex items-center justify-between gap-2 border-t border-current/10 pt-2.5 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0 opacity-75">
                  <Sparkles className="size-3.5 text-[#0F6FFF] shrink-0" />
                  <span className="truncate">{pacing.phaseAdvice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    setOpen(false);
                  }}
                  className="shrink-0 font-semibold text-[#0F6FFF] dark:text-[#6db5ff] hover:underline cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
