import React, { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '@/types/task';
import { haptic } from '@/utils/config';
import {
  BLUE_WAVE_COLORS,
  GlassButton,
  GlassCard,
  GlassTabs,
  sweepFrom,
  sweepPage,
  type GlassTabOption,
} from '@/components/liquid-glass';

export type NavSection = 'today' | 'journey' | 'settings';

interface HeaderProps {
  activeSection: NavSection;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectToday: () => void;
  onOpenJourney: () => void;
  onOpenSettings: () => void;
}

const NAV_OPTIONS: readonly GlassTabOption<NavSection>[] = [
  { value: 'today', label: 'Today' },
  { value: 'journey', label: '100-Day' },
  { value: 'settings', label: 'Settings' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  theme,
  onToggleTheme,
  onSelectToday,
  onOpenJourney,
  onOpenSettings,
}) => {
  const isDark = theme === 'dark';
  const themeBtnRef = useRef<HTMLDivElement | null>(null);
  const sweepingRef = useRef(false);

  const handleNavChange = (next: NavSection) => {
    haptic();
    if (next === 'today') onSelectToday();
    else if (next === 'journey') onOpenJourney();
    else if (next === 'settings') onOpenSettings();
  };

  const handleThemeClick = () => {
    if (sweepingRef.current) return;
    const control = themeBtnRef.current?.querySelector('button') ?? themeBtnRef.current;
    if (control) {
      sweepingRef.current = true;
      const started = sweepPage({
        ...sweepFrom(control, 'top'),
        colors: BLUE_WAVE_COLORS,
        work: Promise.resolve(),
        tune: {
          gather: 140,
          snap: 95,
          letGo: 150,
          beat: 0,
        },
        change: () => {
          flushSync(() => {
            onToggleTheme();
          });
        },
      });
      if (started) {
        window.setTimeout(() => {
          sweepingRef.current = false;
        }, 420);
        return;
      }
      sweepingRef.current = false;
    }
    onToggleTheme();
  };

  return (
    <header
      data-sweep-above=""
      className="sticky top-0 z-30 pointer-events-none pt-3 px-3 sm:px-6"
    >
      <GlassCard
        blur={12}
        tint={0.62}
        className="pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 sm:gap-8 !rounded-full px-3 sm:px-5 border border-[var(--border-hairline)] shadow-[0_8px_28px_rgb(0_0_0/0.06)] dark:shadow-[0_10px_32px_rgb(0_0_0/0.35)]"
      >
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={onSelectToday}
          className="font-display text-[14px] sm:text-[17px] font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0 cursor-pointer text-left pl-1"
        >
          Daily Tasks
        </button>

        {/* Zone 2: Liquid Glass Traveling-Lens Navigation */}
        <nav aria-label="Primary navigation" className="shrink-0">
          <GlassTabs
            aria-label="Primary sections"
            size="sm"
            value={activeSection}
            onValueChange={handleNavChange}
            options={NAV_OPTIONS}
          />
        </nav>

        {/* Zone 3: Single primary theme toggle */}
        <div ref={themeBtnRef} className="shrink-0">
          <GlassButton
            size="sm"
            material="clear"
            tempo="quick"
            onClick={handleThemeClick}
            aria-label="Switch theme"
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="!w-8 !px-0 !gap-0 sm:!w-auto sm:!px-3.5"
          >
            <span className="inline-flex items-center justify-center sm:gap-1.5">
              {isDark ? <Sun className="size-4 shrink-0" /> : <Moon className="size-4 shrink-0" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </span>
          </GlassButton>
        </div>
      </GlassCard>
    </header>
  );
};
