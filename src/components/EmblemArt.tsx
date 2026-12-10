import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Check, Lock, Sparkles, X } from 'lucide-react';
import type { RarityTier } from '@/types/task';
import { RARITY_META, haptic } from '@/utils/config';

export type EmblemSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'showcase';

const SIZE_CLASSES: Record<EmblemSize, string> = {
  xs: 'size-7 rounded-lg',
  sm: 'size-10 rounded-xl',
  md: 'size-12 rounded-2xl',
  lg: 'size-14 rounded-2xl',
  xl: 'size-20 rounded-[22px]',
  showcase: 'size-44 sm:size-52 rounded-[36px]',
};

const INNER_RADIUS_CLASSES: Record<EmblemSize, string> = {
  xs: 'rounded-[6px]',
  sm: 'rounded-[10px]',
  md: 'rounded-[14px]',
  lg: 'rounded-[14px]',
  xl: 'rounded-[20px]',
  showcase: 'rounded-[34px]',
};

const FRAME_STYLES: Record<
  RarityTier,
  {
    unlockedShell: string;
    lockedShell: string;
    innerRing: string;
    ambientGlow?: string;
    hasSheen: boolean;
    hasPrismaticRing: boolean;
  }
> = {
  common: {
    unlockedShell:
      'ring-1 ring-slate-400/35 dark:ring-white/15 shadow-[0_4px_12px_rgba(0,0,0,0.18)]',
    lockedShell: 'ring-1 ring-current/14',
    innerRing: 'ring-1 ring-inset ring-white/10',
    hasSheen: false,
    hasPrismaticRing: false,
  },
  uncommon: {
    unlockedShell:
      'ring-1 ring-amber-500/45 shadow-[0_6px_18px_rgba(217,119,6,0.24)]',
    lockedShell: 'ring-1 ring-amber-500/24',
    innerRing: 'ring-1 ring-inset ring-amber-300/20',
    hasSheen: false,
    hasPrismaticRing: false,
  },
  rare: {
    unlockedShell:
      'ring-1 ring-sky-400/55 shadow-[0_8px_22px_rgba(59,130,246,0.3)]',
    lockedShell: 'ring-1 ring-sky-400/28',
    innerRing: 'ring-1 ring-inset ring-sky-300/25',
    hasSheen: false,
    hasPrismaticRing: false,
  },
  epic: {
    unlockedShell:
      'ring-[1.5px] ring-purple-400/65 shadow-[0_10px_26px_rgba(168,85,247,0.36)]',
    lockedShell: 'ring-1 ring-purple-400/36 shadow-[0_6px_18px_rgba(168,85,247,0.16)]',
    innerRing: 'ring-1 ring-inset ring-cyan-200/30',
    ambientGlow:
      'radial-gradient(circle at 50% 50%, rgba(168,85,247,0.34), rgba(6,182,212,0.16) 55%, transparent 75%)',
    hasSheen: true,
    hasPrismaticRing: false,
  },
  legendary: {
    unlockedShell:
      'ring-[1.5px] ring-amber-400/80 shadow-[0_12px_32px_rgba(234,179,8,0.44)]',
    lockedShell: 'ring-[1.5px] ring-amber-400/50 shadow-[0_8px_24px_rgba(234,179,8,0.2)]',
    innerRing: 'ring-1 ring-inset ring-amber-200/45',
    ambientGlow:
      'radial-gradient(circle at 50% 50%, rgba(245,158,11,0.42), rgba(236,72,153,0.18) 58%, transparent 78%)',
    hasSheen: true,
    hasPrismaticRing: false,
  },
  mythic: {
    unlockedShell:
      'shadow-[0_14px_38px_rgba(16,185,129,0.38),0_0_24px_rgba(245,158,11,0.3)]',
    lockedShell:
      'shadow-[0_10px_28px_rgba(16,185,129,0.22),0_0_18px_rgba(245,158,11,0.18)]',
    innerRing: 'ring-1 ring-inset ring-white/35',
    ambientGlow:
      'radial-gradient(circle at 50% 50%, rgba(52,211,153,0.44), rgba(251,191,36,0.3) 52%, transparent 78%)',
    hasSheen: true,
    hasPrismaticRing: true,
  },
};

interface EmblemArtProps {
  src: string;
  alt: string;
  rarity: RarityTier;
  size?: EmblemSize;
  unlocked?: boolean;
  showLockIndicator?: boolean;
  priority?: boolean;
  className?: string;
}

export const EmblemArt: React.FC<EmblemArtProps> = ({
  src,
  alt,
  rarity,
  size = 'md',
  unlocked = true,
  showLockIndicator = true,
  priority = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const frame = FRAME_STYLES[rarity];
  const sizeClass = SIZE_CLASSES[size];
  const innerRadius = INNER_RADIUS_CLASSES[size];
  const isPrestige = rarity === 'legendary' || rarity === 'mythic';
  const showAmbient = Boolean(frame.ambientGlow && (unlocked || isPrestige));

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${sizeClass} ${className}`}
    >
      {/* Subtle ambient glow behind Epic / Legendary / Mythic medallions */}
      {showAmbient && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-[inherit] blur-md transition-opacity duration-300 ${
            unlocked ? 'opacity-80' : 'opacity-45'
          }`}
          style={{ background: frame.ambientGlow }}
        />
      )}

      {/* Animated iridescent conic diamond-gold frame for Mythic tier */}
      {frame.hasPrismaticRing ? (
        <span
          aria-hidden="true"
          className={`relative flex size-full items-center justify-center overflow-hidden rounded-[inherit] p-[2px] ${
            unlocked ? frame.unlockedShell : frame.lockedShell
          }`}
        >
          <span
            className={`emblem-prismatic-ring pointer-events-none absolute -inset-[45%] ${
              unlocked ? 'opacity-95' : 'opacity-65'
            }`}
            style={{
              background:
                'conic-gradient(from 0deg, #f59e0b, #34d399, #38bdf8, #f472b6, #fde68a, #f59e0b)',
            }}
          />
          <span className={`relative flex size-full items-center justify-center overflow-hidden bg-black ${innerRadius}`}>
            {renderVisual()}
          </span>
        </span>
      ) : (
        <span
          className={`relative flex size-full items-center justify-center overflow-hidden rounded-[inherit] bg-black ${
            unlocked ? frame.unlockedShell : frame.lockedShell
          }`}
        >
          {renderVisual()}
        </span>
      )}

      {/* Quiet lock badge strictly on medium+ locked medallions */}
      {!unlocked && showLockIndicator && size !== 'xs' && (
        <span
          aria-hidden="true"
          className={`absolute -bottom-1 -right-1 z-10 flex items-center justify-center rounded-full border border-white/18 bg-[#0f1116]/94 text-white/80 shadow-sm backdrop-blur-md ${
            size === 'showcase'
              ? 'size-9'
              : size === 'xl'
              ? 'size-6'
              : 'size-4.5'
          }`}
        >
          <Lock
            className={
              size === 'showcase'
                ? 'size-4'
                : size === 'xl'
                ? 'size-3'
                : 'size-2.5'
            }
          />
        </span>
      )}
    </span>
  );

  function renderVisual() {
    return (
      <>
        {!imgFailed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="sync"
            draggable={false}
            onError={() => setImgFailed(true)}
            className={`size-full object-cover transition-all duration-300 ${
              unlocked
                ? 'opacity-100 saturate-[1.06]'
                : isPrestige
                ? 'opacity-92 saturate-[0.88] brightness-[0.88] contrast-[1.04]'
                : rarity === 'epic'
                ? 'opacity-85 saturate-[0.78] brightness-[0.82]'
                : 'opacity-76 saturate-[0.55] brightness-[0.74]'
            }`}
          />
        ) : (
          <span
            className="flex size-full items-center justify-center"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${RARITY_META[rarity].accent}44, #090b10 78%)`,
            }}
          >
            <Award
              className="size-1/2 opacity-80"
              style={{ color: RARITY_META[rarity].accent }}
            />
          </span>
        )}

        {/* Inner specular bezel ring */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-[inherit] ${frame.innerRing}`}
        />

        {/* Metallic light reflection sweep on Epic, Legendary & Mythic */}
        {frame.hasSheen && unlocked && (
          <span
            aria-hidden="true"
            className="emblem-sheen-bar pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
        )}
      </>
    );
  }
};

export interface EmblemInspectPayload {
  kind: 'level' | 'badge';
  name: string;
  subtitle: string;
  requirement: string;
  progressLabel: string;
  rarity: RarityTier;
  emblemSrc: string;
  unlocked: boolean;
  accent: string;
}

interface EmblemInspectModalProps {
  item: EmblemInspectPayload | null;
  onClose: () => void;
}

export const EmblemInspectModal: React.FC<EmblemInspectModalProps> = ({
  item,
  onClose,
}) => {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          key="emblem-inspect-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => {
              haptic();
              onClose();
            }}
            className="fixed inset-0 bg-black/62 backdrop-blur-md"
          />

          {/* Liquid Glass Showcase Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="emblem-inspect-title"
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-[32px] border border-[var(--border-strong)] bg-[var(--surface-panel)]/95 p-6 text-center shadow-[0_28px_72px_rgba(0,0,0,0.42)] backdrop-blur-2xl"
          >
            {/* Subtle radial accent glow matching the emblem rarity */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 size-64 -translate-x-1/2 rounded-full opacity-25 blur-3xl"
              style={{ backgroundColor: item.accent }}
            />

            <button
              type="button"
              onClick={() => {
                haptic();
                onClose();
              }}
              aria-label="Close emblem preview"
              className="absolute right-4 top-4 z-10 inline-flex size-9 items-center justify-center rounded-full bg-current/8 text-[var(--ink-secondary)] hover:bg-current/15 hover:text-[var(--ink-primary)] transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF]"
            >
              <X className="size-4" />
            </button>

            <div className="relative pt-2 flex flex-col items-center">
              <motion.div
                initial={{ scale: 0.86, rotate: -4 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24, delay: 0.04 }}
              >
                <EmblemArt
                  src={item.emblemSrc}
                  alt={`${item.name} ${RARITY_META[item.rarity].label} emblem`}
                  rarity={item.rarity}
                  size="showcase"
                  unlocked={item.unlocked}
                  priority
                />
              </motion.div>

              {/* Clean Unboxed Rarity & Status Metadata */}
              <div className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold">
                <span className={RARITY_META[item.rarity].textClass}>
                  {RARITY_META[item.rarity].label}{' '}
                  {item.kind === 'level' ? 'Rank' : 'Badge'}
                </span>
                <span aria-hidden="true" className="opacity-35">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    item.unlocked
                      ? 'text-[#30d158]'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {item.unlocked ? (
                    <>
                      <Check className="size-3.5 stroke-[2.75]" />
                      Unlocked
                    </>
                  ) : (
                    <>
                      <Lock className="size-3" />
                      Locked
                    </>
                  )}
                </span>
              </div>

              <h3
                id="emblem-inspect-title"
                className="mt-1.5 font-display text-xl font-bold tracking-tight text-[var(--ink-primary)]"
              >
                {item.name}
              </h3>

              <p className="mt-1.5 text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[28ch]">
                {item.subtitle}
              </p>

              <div className="mt-5 w-full rounded-2xl border border-current/10 bg-current/[0.04] px-4 py-3 text-left flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Unlock requirement
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[var(--ink-primary)]">
                    {item.requirement}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-[var(--ink-primary)] shrink-0">
                  {item.unlocked && <Sparkles className="size-3.5 text-[#30d158]" />}
                  {item.progressLabel}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
