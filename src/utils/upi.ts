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
 * Builds a standard NPCI UPI deep-link URI suitable for QR encoding and mobile UPI app intents.
 */
export function buildUpiUri(amount?: number | null, note = 'Support Daily Tasks'): string {
  const params = new URLSearchParams();
  params.set('pa', DEVELOPER_UPI_ID);
  params.set('pn', DEVELOPER_NAME);
  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    params.set('am', String(Math.round(Math.min(amount, UPI_MAX_AMOUNT))));
  }
  params.set('cu', 'INR');
  if (note.trim()) {
    params.set('tn', note.trim());
  }
  // UPI apps expect %20 for spaces rather than +
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`;
}
