/**
 * Draws a ShareCardData to a 1080×1350 PNG in the browser (Canvas 2D).
 * Nothing is sent to a server: the image and its QR code are built locally.
 *
 * Brand look follows src/lib/og/card.tsx (dark indigo gradient, star mark,
 * one accent colour per tool). Arabic/Urdu cards are mirrored (text and
 * QR block aligned to the right) and use the site's own Arabic/Urdu fonts
 * (Noto Naskh Arabic / Noto Nastaliq Urdu from src/fonts via next/font),
 * loaded before drawing.
 */
import QRCode from 'qrcode';
import { displayUrl } from './links';
import type { ShareCardData } from './types';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

const LATIN_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';
const EMOJI_STACK = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Segoe UI Symbol"';

/** CSS custom property set by next/font (e.g. --font-arabic-ui), resolved to its family list. */
function cssVarFamily(name: string): string {
  if (typeof document === 'undefined') return '';
  const holders = [document.querySelector('.font-urdu'), document.documentElement].filter(Boolean) as Element[];
  for (const el of holders) {
    const v = getComputedStyle(el).getPropertyValue(name).trim();
    if (v) return v;
  }
  return '';
}

export interface CardFonts {
  /** Family list for the card's main script. */
  main: string;
  /** Family list for Arabic-script names (always Naskh, readable at small sizes). */
  arabic: string;
  /** Extra line-height factor (Nastaliq needs more room). */
  lineFactor: number;
}

export function resolveFonts(lang: ShareCardData['lang']): CardFonts {
  const naskh = [cssVarFamily('--font-arabic-ui'), "'Noto Naskh Arabic'", "'Amiri'"].filter(Boolean).join(', ');
  const arabic = `${naskh}, ${LATIN_STACK}, ${EMOJI_STACK}`;
  if (lang === 'ur') {
    const nastaliq = [cssVarFamily('--font-urdu'), "'Noto Nastaliq Urdu'"].filter(Boolean).join(', ');
    return { main: `${nastaliq}, ${arabic}`, arabic, lineFactor: 1.75 };
  }
  if (lang === 'ar') return { main: arabic, arabic, lineFactor: 1.45 };
  return { main: `${LATIN_STACK}, ${naskh}, ${EMOJI_STACK}`, arabic, lineFactor: 1.3 };
}

/** Wait until the fonts the card needs are loaded (the Arabic subset is not preloaded). */
export async function loadCardFonts(fonts: CardFonts, samples: string[]): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const text = samples.filter(Boolean).join(' ').slice(0, 400) || 'Asrār أسرار';
  try {
    await Promise.all([
      document.fonts.load(`700 64px ${fonts.main}`, text),
      document.fonts.load(`400 40px ${fonts.main}`, text),
      document.fonts.load(`700 56px ${fonts.arabic}`, text),
    ]);
    await document.fonts.ready;
  } catch {
    /* draw with whatever is available */
  }
}

/** Greedy word wrap; long single words are kept whole. Exported for tests. */
export function wrapLines(measure: (s: string) => number, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (measure(next) <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  const used = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (used < words.length && lines.length) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && measure(`${last}…`) > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last.replace(/[\s,.;:،]+$/, '')}…`;
  }
  return lines;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const STAR = 'M 256 82 L 329.91 142.04 L 430 82 L 369.96 182.09 L 430 256 L 369.96 329.91 L 430 430 L 329.91 369.96 L 256 430 L 182.09 369.96 L 82 430 L 142.04 329.91 L 82 256 L 142.04 182.09 L 82 82 L 182.09 142.04 Z';

export function drawStarMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 512, size / 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#4F46E5');
  g.addColorStop(0.5, '#8B5CF6');
  g.addColorStop(1, '#EC4899');
  ctx.fillStyle = g;
  roundRect(ctx, 0, 0, 512, 512, 96);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(new Path2D(STAR));
  ctx.fillStyle = '#FDF4FF';
  ctx.beginPath();
  ctx.arc(256, 256, 55, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8B5CF6';
  ctx.beginPath();
  ctx.arc(256, 256, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const quiet = 2;
  const cell = size / (n + quiet * 2);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x, y, size, size, 18);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.modules.get(r, c)) {
        ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

/** Draw the card onto `canvas` (resized to 1080×1350). */
export function drawShareCard(canvas: HTMLCanvasElement, data: ShareCardData, fonts: CardFonts): void {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const PAD = 88;
  const rtl = data.dir === 'rtl';
  const startX = rtl ? W - PAD : PAD;
  const align: CanvasTextAlign = rtl ? 'right' : 'left';
  const contentW = W - PAD * 2;
  const lf = fonts.lineFactor;
  // Canvas `direction` keeps mixed Arabic/Latin runs (numbers, "asrar.app") in the right order.
  const setDir = (d: 'ltr' | 'rtl') => {
    (ctx as CanvasRenderingContext2D & { direction: string }).direction = d;
  };

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0F172A');
  bg.addColorStop(0.55, '#1E1B4B');
  bg.addColorStop(1, '#0F172A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = (cx: number, cy: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  };
  glow(rtl ? 120 : W - 120, 140, 520, `${data.accent}40`);
  glow(rtl ? W - 80 : 80, H - 120, 460, 'rgba(79,70,229,0.28)');

  // Brand row: star + "Asrār · أسرار" at the start, "asrar.app" at the end.
  const markSize = 72;
  const markX = rtl ? W - PAD - markSize : PAD;
  drawStarMark(ctx, markX, 84, markSize);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E5E7EB';
  ctx.font = `700 40px ${fonts.main}`;
  setDir(rtl ? 'rtl' : 'ltr');
  ctx.textAlign = align;
  ctx.fillText(rtl ? 'أسرار · Asrār' : 'Asrār · أسرار', rtl ? markX - 22 : markX + markSize + 22, 84 + markSize / 2 + 2);
  setDir('ltr');
  ctx.textAlign = rtl ? 'left' : 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `400 30px ${LATIN_STACK}`;
  ctx.fillText('asrar.app', rtl ? PAD : W - PAD, 84 + markSize / 2 + 2);

  // Eyebrow: "Reflection card · Tool"
  let y = 250;
  setDir(rtl ? 'rtl' : 'ltr');
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = data.accent;
  ctx.font = `700 34px ${fonts.main}`;
  ctx.fillText(`${data.eyebrow} · ${data.toolName}`, startX, y);

  if (data.firstName) {
    y += Math.round(54 * lf * 0.8);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `400 34px ${fonts.main}`;
    ctx.fillText(data.firstName, startX, y);
  }

  // Symbol badge + headline
  y += 70;
  const badge = 150;
  const badgeX = rtl ? W - PAD - badge : PAD;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = `${data.accent}99`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(badgeX + badge / 2, y + badge / 2, badge / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (data.symbol) {
    setDir('ltr');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = data.accent;
    const symSize = data.symbol.length > 2 ? 54 : 76;
    ctx.font = `700 ${symSize}px ${LATIN_STACK}, ${EMOJI_STACK}`;
    ctx.fillText(data.symbol, badgeX + badge / 2, y + badge / 2 + 4);
  }

  y += badge + 36;
  setDir(rtl ? 'rtl' : 'ltr');
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  let hSize = data.headline.length > 28 ? 72 : 88;
  ctx.font = `700 ${hSize}px ${fonts.main}`;
  let headLines = wrapLines((s) => ctx.measureText(s).width, data.headline, contentW, 2);
  if (headLines.length > 1 && hSize > 64) {
    hSize = 64;
    ctx.font = `700 ${hSize}px ${fonts.main}`;
    headLines = wrapLines((s) => ctx.measureText(s).width, data.headline, contentW, 2);
  }
  for (const line of headLines) {
    y += Math.round(hSize * (lf - 0.15));
    ctx.fillText(line, startX, y);
  }

  if (data.arabic) {
    y += Math.round(60 * 1.35);
    ctx.fillStyle = '#E9D5FF';
    ctx.font = `700 56px ${fonts.arabic}`;
    setDir('rtl');
    ctx.fillText(data.arabic, startX, y);
    setDir(rtl ? 'rtl' : 'ltr');
  }

  if (data.subline) {
    y += Math.round(42 * lf) + 8;
    ctx.fillStyle = '#C7D2FE';
    ctx.font = `400 40px ${fonts.main}`;
    ctx.fillText(data.subline, startX, y);
  }

  // Reflection box
  const footerTop = H - 340;
  if (data.reflection) {
    const boxTop = y + 48;
    const textSize = 36;
    const lineH = Math.round(textSize * (lf + 0.15));
    const maxLines = Math.max(1, Math.min(4, Math.floor((footerTop - 40 - boxTop - 56) / lineH)));
    ctx.font = `400 ${textSize}px ${fonts.main}`;
    const lines = wrapLines((s) => ctx.measureText(s).width, data.reflection, contentW - 72, maxLines);
    const boxH = lines.length * lineH + 56;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, PAD, boxTop, contentW, boxH, 28);
    ctx.fill();
    ctx.fillStyle = data.accent;
    ctx.fillRect(rtl ? W - PAD - 8 : PAD, boxTop + 24, 8, boxH - 48);
    ctx.fillStyle = '#E2E8F0';
    let ty = boxTop + 28 + textSize;
    for (const line of lines) {
      ctx.fillText(line, rtl ? W - PAD - 40 : PAD + 40, ty);
      ty += lineH;
    }
  }

  // Footer: QR + scan label + short link + disclaimer
  const qrSize = 220;
  const qrX = rtl ? PAD : W - PAD - qrSize;
  const qrY = H - 300;
  drawQr(ctx, data.url, qrX, qrY, qrSize);
  const textX = rtl ? W - PAD : PAD;
  setDir(rtl ? 'rtl' : 'ltr');
  ctx.textAlign = align;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 38px ${fonts.main}`;
  ctx.fillText(data.scanLabel, textX, qrY + 56);
  setDir('ltr');
  ctx.fillStyle = data.accent;
  ctx.font = `700 34px ${LATIN_STACK}`;
  const shortUrl = displayUrl(data.tool, data.lang);
  ctx.fillText(shortUrl, textX, qrY + 56 + 64);
  setDir(rtl ? 'rtl' : 'ltr');
  ctx.fillStyle = '#94A3B8';
  ctx.font = `400 30px ${fonts.main}`;
  const discLines = wrapLines((s) => ctx.measureText(s).width, data.disclaimer, contentW - qrSize - 40, 2);
  let dy = qrY + 56 + 64 + Math.round(30 * lf) + 14;
  for (const line of discLines) {
    ctx.fillText(line, textX, dy);
    dy += Math.round(30 * lf);
  }

  // Free-tier watermark (small, low contrast).
  if (data.showWatermark) {
    setDir('ltr');
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = `600 24px ${LATIN_STACK}`;
    ctx.fillText('asrar.app', W / 2, H - 34);
  }
}

/** Render to a PNG Blob. */
export async function renderShareCardPng(data: ShareCardData): Promise<Blob> {
  const fonts = resolveFonts(data.lang);
  await loadCardFonts(fonts, [data.headline, data.arabic ?? '', data.subline ?? '', data.reflection ?? '', data.eyebrow, data.toolName]);
  const canvas = document.createElement('canvas');
  drawShareCard(canvas, data, fonts);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}
