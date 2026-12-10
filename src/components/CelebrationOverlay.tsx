import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Trophy, X } from 'lucide-react';
import type { CelebrationPayload } from '@/types/task';
import { RARITY_META, haptic } from '@/utils/config';
import { EmblemArt } from '@/components/EmblemArt';

interface CelebrationOverlayProps {
  celebration: CelebrationPayload | null;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 6000;

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  celebration,
  onDismiss,
}) => {
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [celebration, onDismiss]);

  // Prioritize the highest-difficulty newly unlocked badge as hero emblem if present
  const primaryBadge =
    celebration && celebration.unlockedBadges.length > 0
      ? [...celebration.unlockedBadges].sort(
          (a, b) => b.difficultyRank - a.difficultyRank
        )[0]
      : null;

  const heroLevel = celebration?.newLevel ?? null;

  const accentColor =
    celebration?.kind === 'level-up' && heroLevel
      ? heroLevel.accent
      : primaryBadge
      ? primaryBadge.accent
      : '#30d158';

  const kicker =
    celebration?.kind === 'full-day'
      ? 'Full Day Complete'
      : celebration?.kind === 'level-up' && heroLevel
      ? `${RARITY_META[heroLevel.rarity].label} Rank Promoted`
      : primaryBadge
      ? `${RARITY_META[primaryBadge.rarity].label} Badge Unlocked`
      : 'Achievement Unlocked';

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key={celebration.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.85 }}
          className="fixed inset-x-4 top-20 z-[55] mx-auto w-full max-w-md pointer-events-auto"
        >
          <div className="relative overflow-hidden rounded-[26px] border border-[var(--border-strong)] bg-[var(--surface-panel)]/95 backdrop-blur-2xl p-4 shadow-[0_24px_60px_rgb(0_0_0/0.22)]">
            {/* Soft radial celebration glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -left-10 size-40 rounded-full opacity-25 blur-2xl"
              style={{ backgroundColor: accentColor }}
            />

            <div className="relative flex items-start gap-3.5">
              {/* Animated Authentic Emblem Medallion */}
              <motion.div
                initial={{ scale: 0.5, rotate: -14 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 20, delay: 0.06 }}
                className="shrink-0"
              >
                {heroLevel && celebration.kind === 'level-up' ? (
                  <EmblemArt
                    src={heroLevel.emblemSrc}
                    alt={`${heroLevel.name} rank emblem`}
                    rarity={heroLevel.rarity}
                    size="md"
                    unlocked
                    priority
                  />
                ) : primaryBadge ? (
                  <EmblemArt
                    src={primaryBadge.emblemSrc}
                    alt={`${primaryBadge.name} badge emblem`}
                    rarity={primaryBadge.rarity}
                    size="md"
                    unlocked
                    priority
                  />
                ) : (
                  <div
                    className="flex size-12 items-center justify-center rounded-2xl text-white shadow-lg"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Trophy className="size-5" />
                  </div>
                )}
              </motion.div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-bold tracking-wide"
                    style={{ color: accentColor }}
                  >
                    {kicker}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {celebration.xpGained > 0 && (
                      <span className="font-mono text-[11px] font-bold tabular-nums text-[#22a947] dark:text-[#4ade80]">
                        +<NumberFlow value={celebration.xpGained} /> XP
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        haptic();
                        onDismiss();
                      }}
                      aria-label="Dismiss celebration"
                      className="inline-flex size-7 items-center justify-center rounded-full bg-current/10 hover:bg-current/18 transition-colors cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-0.5 font-display text-[15px] font-bold tracking-tight text-[var(--ink-primary)]">
                  {celebration.title}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {celebration.subtitle}
                </p>

                {/* Newly Unlocked Badges List with real mini emblems */}
                {celebration.unlockedBadges.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {celebration.unlockedBadges.map((badge) => (
                      <span
                        key={badge.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-current/10 bg-current/[0.04] pr-2.5 pl-1 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]"
                      >
                        <EmblemArt
                          src={badge.emblemSrc}
                          alt={badge.name}
                          rarity={badge.rarity}
                          size="xs"
                          unlocked
                          showLockIndicator={false}
                        />
                        <span>{badge.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Smooth Auto-Dismiss Progress Hairline */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left center', backgroundColor: accentColor }}
              className="absolute bottom-0 left-0 right-0 h-[2.5px] opacity-65"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
