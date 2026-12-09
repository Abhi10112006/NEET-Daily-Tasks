import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Loader2,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  DEVELOPER_NAME,
  DEVELOPER_UPI_ID,
  buildUpiUri,
  parseUpiAmount,
} from '@/utils/upi';
import { renderUpiQrCardPng, triggerBlobDownload } from '@/utils/upiQrExport';
import { haptic } from '@/utils/config';
import { createNoAutofillProps } from '@/utils/noAutofill';
import {
  GlassButton,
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

const HOLD_DURATION_MS = 420;

interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

export const DonateModal: React.FC<DonateModalProps> = ({ open, onClose }) => {
  const [chip, setChip] = useState<AmountChip>('51');
  const [customRaw, setCustomRaw] = useState('');
  const [copied, setCopied] = useState(false);
  const [qrMenuOpen, setQrMenuOpen] = useState(false);
  const [holdingQr, setHoldingQr] = useState(false);
  const [qrBusy, setQrBusy] = useState<'download' | 'share' | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdOriginRef = useRef<{ x: number; y: number } | null>(null);
  const holdTriggeredRef = useRef(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const noAutofill = useMemo(() => createNoAutofillProps('amt'), []);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingQr(false);
    holdOriginRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) {
      setQrMenuOpen(false);
      clearHoldTimer();
    }
  }, [open, clearHoldTimer]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  // Escape key closes QR menu first, then smoothly dismisses modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (qrMenuOpen) {
        setQrMenuOpen(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, qrMenuOpen, onClose]);

  const activeAmount: number | null =
    chip === 'custom' ? parseUpiAmount(customRaw) : Number(chip);

  const upiUri = buildUpiUri(activeAmount);

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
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
    return ok;
  };

  const handleCopyUpi = async () => {
    haptic();
    const ok = await copyTextToClipboard(DEVELOPER_UPI_ID);
    setCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    toast.success(ok ? `UPI ID copied: ${DEVELOPER_UPI_ID}` : DEVELOPER_UPI_ID);
  };

  const openQrMenu = useCallback(() => {
    haptic();
    setQrMenuOpen(true);
  }, []);

  const handleQrPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (qrMenuOpen) return;
    if (e.pointerType === 'touch') {
      holdTriggeredRef.current = false;
      holdOriginRef.current = { x: e.clientX, y: e.clientY };
      setHoldingQr(true);
      holdTimerRef.current = window.setTimeout(() => {
        holdTriggeredRef.current = true;
        setHoldingQr(false);
        openQrMenu();
      }, HOLD_DURATION_MS);
    }
  };

  const handleQrPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdOriginRef.current) return;
    const dx = Math.abs(e.clientX - holdOriginRef.current.x);
    const dy = Math.abs(e.clientY - holdOriginRef.current.y);
    if (dx > 10 || dy > 10) {
      clearHoldTimer();
    }
  };

  const handleQrPointerUp = () => {
    clearHoldTimer();
  };

  const handleQrClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // On touch devices, a long-press opens the menu; avoid double-firing on click after long-press
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      e.preventDefault();
      return;
    }
    const isCoarseTouch =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (!isCoarseTouch) {
      openQrMenu();
    }
  };

  const handleQrKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openQrMenu();
    }
  };

  const getQrSvg = (): SVGSVGElement | null => {
    return qrContainerRef.current?.querySelector('svg') ?? null;
  };

  const handleDownloadQr = async () => {
    if (qrBusy) return;
    const svg = getQrSvg();
    if (!svg) return;
    haptic();
    setQrBusy('download');
    try {
      const blob = await renderUpiQrCardPng(svg, activeAmount);
      const filename =
        activeAmount !== null
          ? `abhinav-upi-qr-${activeAmount}.png`
          : 'abhinav-upi-qr.png';
      triggerBlobDownload(blob, filename);
      setQrMenuOpen(false);
      toast.success('UPI QR saved — scan it from your UPI app gallery!');
    } catch {
      toast('Could not generate QR image. Try copying the UPI ID.');
    } finally {
      setQrBusy(null);
    }
  };

  const handleShareQr = async () => {
    if (qrBusy) return;
    const svg = getQrSvg();
    if (!svg) return;
    haptic();
    setQrBusy('share');
    try {
      const blob = await renderUpiQrCardPng(svg, activeAmount);
      const filename =
        activeAmount !== null
          ? `abhinav-upi-qr-${activeAmount}.png`
          : 'abhinav-upi-qr.png';
      const file = new File([blob], filename, { type: 'image/png' });
      const shareText =
        activeAmount !== null
          ? `Support ${DEVELOPER_NAME} (Daily Tasks) with ₹${activeAmount} via UPI: ${DEVELOPER_UPI_ID}`
          : `Support ${DEVELOPER_NAME} (Daily Tasks) via UPI: ${DEVELOPER_UPI_ID}`;

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Support ${DEVELOPER_NAME} via UPI`,
            text: shareText,
            files: [file],
          });
          setQrMenuOpen(false);
          toast.success('UPI QR shared!');
          return;
        }
        await navigator.share({
          title: `Support ${DEVELOPER_NAME} via UPI`,
          text: shareText,
        });
        setQrMenuOpen(false);
        toast.success('UPI details shared!');
        return;
      }

      // Desktop fallback: download PNG & copy UPI details cleanly
      triggerBlobDownload(blob, filename);
      await copyTextToClipboard(DEVELOPER_UPI_ID);
      setQrMenuOpen(false);
      toast.success('QR downloaded & UPI ID copied for easy sharing!');
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        toast('Could not share right now — try Download QR instead.');
      }
    } finally {
      setQrBusy(null);
    }
  };

  const handlePayViaUpiApp = () => {
    haptic();

    // Detect if the browser switches away to a UPI app
    let leftPage = false;
    const markLeft = () => {
      leftPage = true;
    };
    window.addEventListener('blur', markLeft, { once: true });
    document.addEventListener('visibilitychange', markLeft, { once: true });

    // Trigger compliant NPCI upi://pay?... intent cleanly via programmatic anchor
    const link = document.createElement('a');
    link.href = upiUri;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      window.removeEventListener('blur', markLeft);
      document.removeEventListener('visibilitychange', markLeft);
      if (!leftPage) {
        toast('Scan or save the QR code to pay in BHIM, GPay, PhonePe, or Paytm.', {
          duration: 4200,
        });
      }
    }, 1400);
  };

  const cornerColor = copied
    ? 'border-[#30d158]'
    : holdingQr || qrMenuOpen
    ? 'border-[#30d158] scale-105'
    : 'border-[#0F6FFF] dark:border-[#4c9aff]';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="donate-modal-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          {/* Smoothly Blurred Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              haptic();
              onClose();
            }}
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
          />

          {/* Silky Spring Liquid Glass Dialog Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="donate-dialog-title"
            aria-describedby="donate-dialog-desc"
            initial={{ opacity: 0, scale: 0.93, y: 22 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{
              opacity: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
              y: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
            }}
            className="relative z-10 flex max-h-[calc(100dvh-2rem)] w-[min(27.5rem,100%)] flex-col gap-4 overflow-hidden rounded-[30px] border border-white/16 dark:border-white/14 bg-[var(--surface-panel)]/95 backdrop-blur-2xl p-6 text-[var(--ink-primary)] shadow-[0_32px_80px_rgb(0_0_0/0.42)]"
          >
            {/* Subtle top glass specular rim */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id="donate-dialog-title"
                  className="font-display text-lg font-bold tracking-tight flex items-center gap-2"
                >
                  <Heart
                    className="size-4 text-[#ff453a] fill-[#ff453a] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Support {DEVELOPER_NAME}</span>
                </h2>
                <p
                  id="donate-dialog-desc"
                  className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]"
                >
                  Keep Daily Tasks fast, offline-ready, and ad-free with a quick UPI tip.
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  haptic();
                  onClose();
                }}
                aria-label="Close"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-current/10 hover:bg-current/18 transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </motion.button>
            </div>

            {/* Scrollable Body */}
            <div
              data-overlay-scroll=""
              className="min-h-0 flex-1 overflow-y-auto pr-0.5 space-y-4 pt-0.5"
            >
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

              {/* Creative UPI Collector Pass & Interactive QR Viewfinder */}
              <div className="relative overflow-hidden rounded-[24px] border border-current/12 bg-gradient-to-b from-[#0F6FFF]/[0.07] via-current/[0.03] to-current/[0.05] px-5 pt-4 pb-4.5">
                {/* Pass Header Bar */}
                <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-current/8">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck
                      className="size-3.5 text-[#30d158] shrink-0"
                      aria-hidden="true"
                    />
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

                {/* Precision Corner-Bracketed Interactive QR Viewfinder */}
                <div className="mt-4 flex flex-col items-center">
                  <div
                    ref={qrContainerRef}
                    role="button"
                    tabIndex={0}
                    aria-haspopup="menu"
                    aria-expanded={qrMenuOpen}
                    aria-label="QR code options: click on desktop or hold on mobile to download or share"
                    onPointerDown={handleQrPointerDown}
                    onPointerMove={handleQrPointerMove}
                    onPointerUp={handleQrPointerUp}
                    onPointerCancel={handleQrPointerUp}
                    onPointerLeave={handleQrPointerUp}
                    onClick={handleQrClick}
                    onKeyDown={handleQrKeyDown}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openQrMenu();
                    }}
                    className="group relative p-2.5 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] rounded-3xl"
                  >
                    {/* 4 Precision Viewfinder Corner Brackets */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 left-0 size-5 rounded-tl-xl border-t-[2.5px] border-l-[2.5px] transition-all duration-300 ${cornerColor}`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 right-0 size-5 rounded-tr-xl border-t-[2.5px] border-r-[2.5px] transition-all duration-300 ${cornerColor}`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-0 left-0 size-5 rounded-bl-xl border-b-[2.5px] border-l-[2.5px] transition-all duration-300 ${cornerColor}`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-0 right-0 size-5 rounded-br-xl border-b-[2.5px] border-r-[2.5px] transition-all duration-300 ${cornerColor}`}
                    />

                    {/* Subtle radial hold-progress halo while long-pressing on touch */}
                    <AnimatePresence>
                      {holdingQr && (
                        <motion.span
                          key="hold-halo"
                          aria-hidden="true"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1.05 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: HOLD_DURATION_MS / 1000, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-0 rounded-[22px] ring-2 ring-[#30d158]/80 bg-[#30d158]/10"
                        />
                      )}
                    </AnimatePresence>

                    <motion.div
                      key={activeAmount ?? 'any'}
                      initial={{ opacity: 0.9, scale: 0.96 }}
                      animate={{
                        opacity: 1,
                        scale: holdingQr ? 0.95 : 1,
                      }}
                      whileHover={{ scale: 1.018 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className="relative overflow-hidden rounded-2xl bg-white p-3.5 shadow-[0_12px_30px_rgb(0_0_0/0.18)] ring-1 ring-black/6"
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

                      {/* Subtle GPU-only Laser Scan Shimmer (pauses while menu open) */}
                      {!qrMenuOpen && (
                        <motion.div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-2 top-2 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#0F6FFF]/55 to-transparent"
                          animate={{ y: [0, 172, 0] }}
                          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}
                    </motion.div>
                  </div>

                  <p className="mt-3 text-[11px] opacity-70 tracking-tight text-center">
                    Click or hold QR to download &amp; share
                  </p>
                </div>

                {/* Premium Animated Liquid Glass QR Download & Share Option Menu */}
                <AnimatePresence>
                  {qrMenuOpen && (
                    <motion.div
                      key="qr-action-menu"
                      role="menu"
                      aria-label="QR code actions"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) setQrMenuOpen(false);
                      }}
                      className="absolute inset-0 z-20 flex items-center justify-center rounded-[24px] bg-black/45 backdrop-blur-md p-4"
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.88, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                        className="relative w-full max-w-[240px] overflow-hidden rounded-[22px] border border-white/20 bg-[var(--surface-panel)]/95 backdrop-blur-2xl p-2 shadow-[0_24px_56px_rgb(0_0_0/0.38)]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
                        />

                        <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                            QR Options
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              haptic();
                              setQrMenuOpen(false);
                            }}
                            aria-label="Close QR options"
                            className="inline-flex size-6 items-center justify-center rounded-full bg-current/10 hover:bg-current/18 transition-colors cursor-pointer"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <motion.button
                            type="button"
                            role="menuitem"
                            whileTap={{ scale: 0.97 }}
                            disabled={qrBusy !== null}
                            onClick={handleDownloadQr}
                            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-[#0F6FFF]/14 active:bg-[#0F6FFF]/20 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#0F6FFF] disabled:opacity-50"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#0F6FFF]/15 text-[#0F6FFF] dark:text-[#6db5ff]">
                              {qrBusy === 'download' ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Download className="size-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">Download QR</div>
                              <div className="text-[11px] opacity-65">
                                Save PNG for gallery scan
                              </div>
                            </div>
                          </motion.button>

                          <motion.button
                            type="button"
                            role="menuitem"
                            whileTap={{ scale: 0.97 }}
                            disabled={qrBusy !== null}
                            onClick={handleShareQr}
                            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-[#30d158]/14 active:bg-[#30d158]/20 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#30d158] disabled:opacity-50"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#30d158]/15 text-[#22a947] dark:text-[#4ade80]">
                              {qrBusy === 'share' ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Share2 className="size-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">Share QR</div>
                              <div className="text-[11px] opacity-65">
                                Send image or UPI card
                              </div>
                            </div>
                          </motion.button>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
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

              {/* Primary UPI App Launch CTA (BHIM & NPCI v1.6 compliant) */}
              <div className="space-y-2">
                <GlassButton
                  size="lg"
                  material="tinted"
                  tempo="quick"
                  onClick={handlePayViaUpiApp}
                  icon={<ExternalLink className="size-4" />}
                  iconPosition="end"
                  className="w-full justify-center bg-[#0F6FFF] text-white dark:bg-[#2E85FF] dark:text-white"
                >
                  {activeAmount !== null ? `Pay ₹${activeAmount} via UPI App` : 'Open UPI App'}
                </GlassButton>
                <p className="text-center text-[11px] opacity-60 leading-snug">
                  BHIM · GPay · PhonePe · Paytm — or save QR to scan from gallery
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
