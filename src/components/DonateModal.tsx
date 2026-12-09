import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Check, Copy, ExternalLink, Heart, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DEVELOPER_NAME,
  DEVELOPER_UPI_ID,
  buildUpiUri,
  parseUpiAmount,
} from '@/utils/upi';
import { haptic } from '@/utils/config';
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

  return (
    <GlassDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <GlassDialogContent className="!w-[min(27rem,calc(100%-2rem))] !rounded-[28px] !p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <GlassDialogTitle className="font-display text-lg font-bold tracking-tight flex items-center gap-2">
              <Heart className="size-4 text-[#ff453a] fill-[#ff453a] shrink-0" aria-hidden="true" />
              <span>Support {DEVELOPER_NAME}</span>
            </GlassDialogTitle>
            <GlassDialogDescription className="!mt-1 text-xs leading-relaxed">
              Fuel late-night development &amp; keep Daily Tasks completely free and ad-free via UPI.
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
          <div className="flex flex-col items-center gap-3">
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
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="w-full"
                >
                  <GlassInput
                    size="md"
                    start={<span className="font-mono text-sm font-semibold">₹</span>}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-autocomplete="none"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-form-type="other"
                    value={customRaw}
                    onValueChange={(val) => {
                      const digits = val.replace(/[^\d]/g, '').slice(0, 6);
                      setCustomRaw(digits);
                    }}
                    placeholder="Enter custom amount (INR)"
                    aria-label="Custom donation amount in rupees"
                    clearLabel="Clear custom amount"
                    className="!w-full"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* QR Code Showcase Frame */}
          <div className="flex flex-col items-center rounded-3xl border border-current/10 bg-current/[0.04] px-5 py-5">
            <motion.div
              key={activeAmount ?? 'any'}
              initial={{ opacity: 0.85, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="rounded-2xl bg-white p-3.5 shadow-[0_10px_28px_rgb(0_0_0/0.14)] ring-1 ring-black/5"
              aria-label={`UPI QR code for ${DEVELOPER_NAME}`}
            >
              <QRCodeSVG
                value={upiUri}
                size={164}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0B0D12"
                title={`Scan to pay ${DEVELOPER_NAME} via UPI`}
              />
            </motion.div>

            <div className="mt-3.5 text-center">
              <div className="font-display text-xl font-bold tracking-tight tabular-nums inline-flex items-baseline gap-0.5">
                {activeAmount !== null ? (
                  <>
                    <span>₹</span>
                    <NumberFlow value={activeAmount} />
                  </>
                ) : (
                  <span className="text-base font-semibold">Any UPI amount</span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] opacity-65">
                Scan with GPay · PhonePe · Paytm · BHIM
              </p>
            </div>
          </div>

          {/* UPI ID Row with Liquid Glass Copy Button */}
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-current/12 bg-current/[0.04] px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[11px] opacity-60">UPI ID</div>
              <div className="font-mono text-xs sm:text-[13px] font-medium truncate tabular-nums">
                {DEVELOPER_UPI_ID}
              </div>
            </div>
            <GlassButton
              size="sm"
              material="tinted"
              tempo="quick"
              onClick={handleCopyUpi}
              aria-label={`Copy UPI ID ${DEVELOPER_UPI_ID}`}
              icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              iconPosition="start"
              className={
                copied
                  ? 'bg-[#30d158] text-[#052210]'
                  : 'bg-black/[0.08] text-neutral-900 dark:bg-white/[0.15] dark:text-white'
              }
            >
              {copied ? 'Copied' : 'Copy'}
            </GlassButton>
          </div>

          {/* Primary UPI App Launch CTA */}
          <GlassButton
            asChild
            size="lg"
            material="tinted"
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
