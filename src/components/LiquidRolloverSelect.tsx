import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Clock3 } from 'lucide-react';
import { haptic } from '@/utils/config';

export interface RolloverOption {
  value: number;
  time: string;
  caption: string;
  recommended?: boolean;
}

const ROLLOVER_OPTIONS: RolloverOption[] = [
  { value: 4, time: '4:00 AM', caption: 'Late-night study', recommended: true },
  { value: 0, time: '12:00 AM', caption: 'Midnight reset' },
  { value: 3, time: '3:00 AM', caption: 'Early night owl' },
  { value: 5, time: '5:00 AM', caption: 'Early morning' },
  { value: 6, time: '6:00 AM', caption: 'Sunrise reset' },
];

interface LiquidRolloverSelectProps {
  value: number;
  onChange: (hour: number) => void;
}

export const LiquidRolloverSelect: React.FC<LiquidRolloverSelectProps> = ({
  value,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected =
    ROLLOVER_OPTIONS.find((o) => o.value === value) ?? ROLLOVER_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative space-y-2">
      <div className="flex items-center gap-1.5 px-0.5 text-xs font-medium opacity-75">
        <Clock3 className="size-3.5 opacity-80" />
        <span>New day starts at</span>
      </div>

      {/* Liquid Glass Capsule Trigger */}
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="New day starts at"
        onClick={() => {
          haptic();
          setOpen((prev) => !prev);
        }}
        className={`group relative flex h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 text-left transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] active:scale-[0.99] ${
          open
            ? 'border-[#0F6FFF]/45 bg-[#0F6FFF]/[0.10] shadow-[0_0_0_3px_rgba(15,111,255,0.12)]'
            : 'border-current/14 bg-current/[0.05] hover:border-current/24 hover:bg-current/[0.08]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[13px] font-semibold tabular-nums">
            {selected.time}
          </span>
          <span aria-hidden="true" className="opacity-35">
            ·
          </span>
          <span className="text-xs opacity-75 truncate">{selected.caption}</span>
          {selected.recommended && (
            <span className="hidden sm:inline-flex rounded-md bg-[#0F6FFF]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#0F6FFF] dark:text-[#7ac0ff]">
              Recommended
            </span>
          )}
        </div>

        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 440, damping: 28 }}
          className="opacity-65 shrink-0"
          aria-hidden="true"
        >
          <ChevronDown className="size-4" />
        </motion.span>
      </button>

      {/* Swelling Liquid Glass Dropdown Menu */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="rollover-dropdown"
            role="listbox"
            aria-label="New day start options"
            initial={{ opacity: 0, height: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, height: 'auto', scale: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, scale: 0.96, y: -6 }}
            transition={{
              height: { type: 'spring', stiffness: 380, damping: 30 },
              scale: { type: 'spring', stiffness: 420, damping: 26 },
              opacity: { duration: 0.16 },
              y: { duration: 0.18 },
            }}
            style={{ transformOrigin: 'top center' }}
            className="overflow-hidden"
          >
            <div className="relative rounded-[22px] border border-current/14 bg-[var(--surface-panel)]/95 backdrop-blur-2xl p-1.5 shadow-[0_18px_42px_rgb(0_0_0/0.18)] dark:shadow-[0_20px_48px_rgb(0_0_0/0.48)]">
              {/* Top specular glass rim highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
              />

              <div className="space-y-0.5">
                {ROLLOVER_OPTIONS.map((option, idx) => {
                  const isSelected = option.value === value;
                  return (
                    <motion.button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.16,
                        delay: idx * 0.025,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onClick={() => {
                        haptic();
                        onChange(option.value);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] active:scale-[0.985] ${
                        isSelected
                          ? 'bg-[#0F6FFF]/14 text-[#0F6FFF] dark:bg-[#2E85FF]/22 dark:text-[#7ac0ff]'
                          : 'hover:bg-current/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[13px] font-semibold tabular-nums">
                          {option.time}
                        </span>
                        <span aria-hidden="true" className="opacity-35">
                          ·
                        </span>
                        <span className="text-xs opacity-80 truncate">
                          {option.caption}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {option.recommended && !isSelected && (
                          <span className="text-[10px] font-semibold opacity-55">
                            Default
                          </span>
                        )}
                        {isSelected && (
                          <motion.span
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                            className="flex size-5 items-center justify-center rounded-full bg-[#0F6FFF] text-white"
                          >
                            <Check className="size-3 stroke-[2.75]" />
                          </motion.span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
