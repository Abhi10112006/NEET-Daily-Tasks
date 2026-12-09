import { DEVELOPER_NAME, DEVELOPER_UPI_ID } from './upi';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Converts the rendered QRCodeSVG element into a crisp, high-resolution branded UPI payment card PNG Blob
 * so users can download or share an immediately scannable QR image for BHIM, GPay, PhonePe, or Paytm.
 */
export async function renderUpiQrCardPng(
  svgElement: SVGSVGElement,
  amount: number | null
): Promise<Blob> {
  const width = 840;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Crisp elevated light card background with subtle cool ambient gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#F7F9FC');
  bgGrad.addColorStop(1, '#EEF3FA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  ctx.save();
  ctx.shadowColor = 'rgba(11, 13, 18, 0.10)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48);
  ctx.strokeStyle = 'rgba(15, 111, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header brand & developer title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F6FFF';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('DAILY TASKS · UPI SUPPORT', width / 2, 118);

  ctx.fillStyle = '#0B0D12';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(DEVELOPER_NAME, width / 2, 170);

  // Amount pill
  const amountLabel = amount !== null ? `₹${amount}` : 'Any UPI Amount';
  drawRoundedRect(ctx, width / 2 - 120, 194, 240, 50, 25);
  ctx.fillStyle = 'rgba(15, 111, 255, 0.10)';
  ctx.fill();
  ctx.fillStyle = '#0F6FFF';
  ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(amountLabel, width / 2, 227);

  // Serialize SVG and draw crisp QR inside quiet zone
  const serializer = new XMLSerializer();
  const cloned = svgElement.cloneNode(true) as SVGSVGElement;
  cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', '480');
  cloned.setAttribute('height', '480');
  const svgString = serializer.serializeToString(cloned);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load QR SVG'));
      image.src = svgUrl;
    });

    const qrBoxSize = 516;
    const qrBoxX = (width - qrBoxSize) / 2;
    const qrBoxY = 278;

    drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const qrSize = 468;
    ctx.drawImage(img, (width - qrSize) / 2, qrBoxY + (qrBoxSize - qrSize) / 2, qrSize, qrSize);

    // Center Rupee medallion (safe with QR level="H")
    const cx = width / 2;
    const cy = qrBoxY + qrBoxSize / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#0F6FFF';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('₹', cx, cy + 12);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  // Footer UPI ID + Supported Apps
  ctx.fillStyle = '#0B0D12';
  ctx.font = '600 26px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(DEVELOPER_UPI_ID, width / 2, 858);

  ctx.fillStyle = '#5D6575';
  ctx.font = '500 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('Scan with BHIM · GPay · PhonePe · Paytm · Any UPI App', width / 2, 906);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode QR PNG'))),
      'image/png',
      1
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
