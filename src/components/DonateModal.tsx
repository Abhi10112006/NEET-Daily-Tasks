import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Check, Copy, ExternalLink, Heart, ShieldCheck, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DEVELOPER_NAME,
  DEVELOPER_UPI_ID,
  buildUpiUri,
  parseUpiAmount,
} from '@/utils/upi';
import { haptic } from '@/utils/config';
import { createNoAutofillProps } from '@/utils/noAutofill';
import {
  GlassButton,
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassInput,
  GlassTabs,
  toast,
  type GlassTabOption,
} from '@/components/liquid-glass';

type AmountChip = '11' | '51' | '101' | 'custom';

const AMOUNT_OPTIONS: readonly GlassTabOption<AmountChip>[] = [
  { value: '11', label: '₹11' },
  { value: '51', label: '₹51' },
  { value: '101', label: '₹101' },
  { value: 'custom', label: 'Custom' },
];

interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

export const DonateModal: React.FC<DonateModalProps> = ({ open, onClose }) => {
  const [chip, setChip] = useState<AmountChip>('51');
  const [customRaw, setCustomRaw] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const noAutofill = useMemo(() => createNoAutofillProps('amt'), []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const activeAmount: number | null =
    chip === 'custom' ? parseUpiAmount(customRaw) : Number(chip);

  const upiUri = buildUpiUri(activeAmount);

  const handleCopyUpi = async () => {
    haptic();
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(DEVELOPER_UPI_ID);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = DEVELOPER_UPI_ID;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    toast.success(ok ? `UPI ID copied: ${DEVELOPER_UPI_ID}` : DEVELOPER_UPI_ID);
  };

  const cornerColor = copied
    ? 'border-[#30d158]'
    : 'border-[#0F6FFF] dark:border-[#4c9aff]';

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
        className="!w-[min(27.5rem,calc(100%-2rem))] !rounded-[28px] !p-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <Heart className="size-4 text-[#ff453a] fill-[#ff453a] shrink-0" aria-hidden="true" />
              <span>Support {DEVELOPER_NAME}</span>
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-1 text-xs leading-relaxed">
              Keep Daily Tasks fast, offline-ready, and ad-free with a quick UPI tip.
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

        {/* Scrollable Body */}
        <div data-overlay-scroll="" className="min-h-0 flex-1 overflow-y-auto pr-0.5 space-y-4 pt-1">
          {/* Amount Chips — Liquid Glass Traveling Lens */}
          <div className="flex flex-col items-center gap-2.5">
            <GlassTabs
              aria-label="Donation amount"
              size="md"
              value={chip}
              onValueChange={(next) => {
                haptic();
                setChip(next);
              }}
              options={AMOUNT_OPTIONS}
              className="w-full justify-center"
            />

            {/* Custom Amount Input */}
            <AnimatePresence initial={false}>
              {chip === 'custom' && (
                <motion.div
                  key="custom-amount-field"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="w-full"
                >
                  <GlassInput
                    size="md"
                    start={<span className="font-mono text-sm font-semibold">₹</span>}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    enterKeyHint="done"
                    {...noAutofill}
                    value={customRaw}
                    onValueChange={(val) => {
                      const digits = val.replace(/[^\d]/g, '').slice(0, 6);
                      setCustomRaw(digits);
                    }}
                    placeholder="e.g. 151"
                    aria-label="Custom donation amount in rupees"
                    clearLabel="Clear custom amount"
                    className="!w-full"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Creative UPI Collector Pass & Precision Viewfinder QR */}
          <div className="relative overflow-hidden rounded-[24px] border border-current/12 bg-gradient-to-b from-[#0F6FFF]/[0.07] via-current/[0.03] to-current/[0.05] px-5 pt-4 pb-4.5">
            {/* Pass Header Bar */}
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-current/8">
              <div className="flex items-center gap-1.5 min-w-0">
                <ShieldCheck className="size-3.5 text-[#30d158] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium truncate">{DEVELOPER_NAME}</span>
              </div>
              <div className="font-display text-lg font-bold tracking-tight tabular-nums inline-flex items-baseline gap-0.5 shrink-0">
                {activeAmount !== null ? (
                  <>
                    <span className="text-sm opacity-75">₹</span>
                    <NumberFlow value={activeAmount} />
                  </>
                ) : (
                  <span className="text-xs font-semibold opacity-80">Any amount</span>
                )}
              </div>
            </div>

            {/* Precision Corner-Bracketed QR Viewfinder */}
            <div className="mt-4 flex flex-col items-center">
              <div className="relative p-2.5">
                {/* 4 Precision Viewfinder Corner Brackets */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 left-0 size-5 rounded-tl-xl border-t-[2.5px] border-l-[2.5px] transition-colors duration-300 ${cornerColor}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 right-0 size-5 rounded-tr-xl border-t-[2.5px] border-r-[2.5px] transition-colors duration-300 ${cornerColor}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-0 left-0 size-5 rounded-bl-xl border-b-[2.5px] border-l-[2.5px] transition-colors duration-300 ${cornerColor}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-0 right-0 size-5 rounded-br-xl border-b-[2.5px] border-r-[2.5px] transition-colors duration-300 ${cornerColor}`}
                />

                <motion.div
                  key={activeAmount ?? 'any'}
                  initial={{ opacity: 0.88, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="relative overflow-hidden rounded-2xl bg-white p-3.5 shadow-[0_12px_30px_rgb(0_0_0/0.18)] ring-1 ring-black/6"
                  aria-label={`UPI QR code for ${DEVELOPER_NAME}`}
                >
                  <QRCodeSVG
                    value={upiUri}
                    size={164}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#0B0D12"
                    title={`Scan to pay ${DEVELOPER_NAME} via UPI`}
                  />

                  {/* Centered Rupee Medallion (safe under level="H" 30% error correction) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <span className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm ring-2 ring-white">
                      <span className="flex size-6 items-center justify-center rounded-full bg-[#0F6FFF] text-white font-display text-xs font-bold">
                        ₹
                      </span>
                    </span>
                  </div>

                  {/* Subtle GPU-only Laser Scan Shimmer */}
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 top-2 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#0F6FFF]/55 to-transparent"
                    animate={{ y: [0, 172, 0] }}
                    transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </motion.div>
              </div>

              <p className="mt-3 text-[11px] opacity-65 tracking-tight">
                GPay · PhonePe · Paytm · BHIM · Any UPI App
              </p>
            </div>
          </div>

          {/* Creative Unified Tactile UPI Copy Capsule */}
          <div
            className={`group flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 transition-colors duration-200 ${
              copied
                ? 'border-[#30d158]/50 bg-[#30d158]/[0.10]'
                : 'border-current/14 bg-current/[0.04]'
            }`}
          >
            <button
              type="button"
              onClick={handleCopyUpi}
              className="min-w-0 flex-1 text-left cursor-pointer outline-none"
              title="Tap to copy UPI ID"
            >
              <div className="flex items-center gap-1.5 text-[11px] opacity-60">
                <span>Direct UPI ID</span>
                <span aria-hidden="true">·</span>
                <span>{copied ? 'Ready to paste' : 'Tap to copy'}</span>
              </div>
              <div className="mt-0.5 font-mono text-xs sm:text-[13px] font-semibold truncate tabular-nums">
                {DEVELOPER_UPI_ID}
              </div>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleCopyUpi}
              aria-label={`Copy UPI ID ${DEVELOPER_UPI_ID}`}
              className={`relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold cursor-pointer transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] ${
                copied
                  ? 'bg-[#30d158] text-[#052210] shadow-[0_6px_18px_rgba(48,209,88,0.35)]'
                  : 'bg-[#0F6FFF]/14 text-[#0F6FFF] hover:bg-[#0F6FFF]/22 dark:bg-[#2E85FF]/20 dark:text-[#7cc0ff] dark:hover:bg-[#2E85FF]/30'
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.75 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Check className="size-3.5 stroke-[2.75]" />
                    <span>Copied</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ opacity: 0, scale: 0.75 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.75 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Copy className="size-3.5" />
                    <span>Copy ID</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>

          {/* Primary UPI App Launch CTA */}
          <GlassButton
            asChild
            size="lg"
            material="tinted"
            tempo="quick"
            icon={<ExternalLink className="size-4" />}
            iconPosition="end"
            className="w-full justify-center bg-[#0F6FFF] text-white dark:bg-[#2E85FF] dark:text-white"
          >
            <a href={upiUri} rel="noopener noreferrer">
              {activeAmount !== null ? `Pay ₹${activeAmount} via UPI App` : 'Open UPI App'}
            </a>
          </GlassButton>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
};
