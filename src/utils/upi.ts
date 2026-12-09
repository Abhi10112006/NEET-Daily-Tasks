export const DEVELOPER_NAME = 'Abhinav Yaduvanshi';
export const DEVELOPER_UPI_ID = '7668015123abhi@upi';
export const UPI_PRESET_AMOUNTS = [11, 51, 101] as const;
export const UPI_MAX_AMOUNT = 100000;

/**
 * Parses a custom rupee amount input string into a clean integer between 1 and UPI_MAX_AMOUNT.
 * Returns null if empty or invalid.
 */
export function parseUpiAmount(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(parsed, UPI_MAX_AMOUNT);
}

/**
 * Formats a positive rupee amount strictly to 2 decimal places per NPCI UPI Linking Spec v1.6.
 */
export function formatUpiAmount(amount: number): string {
  const clamped = Math.max(1, Math.min(Math.round(amount), UPI_MAX_AMOUNT));
  return clamped.toFixed(2);
}

/**
 * Builds an NPCI UPI Linking Spec v1.6 compliant URI for both QR codes and BHIM/GPay/PhonePe/Paytm intents.
 * Critically preserves the literal '@' in `pa` (percent-encoding '@' as '%40' causes BHIM to reject the VPA)
 * and formats `am` to two decimal places without merchant-only parameters.
 */
export function buildUpiUri(amount?: number | null, note = 'Support Daily Tasks'): string {
  const parts: string[] = [
    `pa=${DEVELOPER_UPI_ID}`,
    `pn=${encodeURIComponent(DEVELOPER_NAME)}`,
  ];

  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    parts.push(`am=${formatUpiAmount(amount)}`);
  }

  parts.push('cu=INR');

  const cleanNote = note.trim().replace(/[^\w\s-]/g, '').slice(0, 50);
  if (cleanNote) {
    parts.push(`tn=${encodeURIComponent(cleanNote)}`);
  }

  return `upi://pay?${parts.join('&')}`;
}
