/**
 * Draws the dossier's A4 pages on canvas in the browser (1240×1754 px,
 * 150 dpi) and packs them into a PDF (pdf.ts). The browser shapes the text,
 * so Arabic and Urdu are joined and right-to-left, with the site's own Noto
 * Naskh Arabic / Noto Nastaliq Urdu fonts (same loading as the share cards).
 *
 * Pages: 1 cover, 2 letter breakdown, 3 Abjad comparison number + theme,
 * 4 element balance, 5 temperament symbolism, 6 reflection prompts +
 * reminder. The disclaimer is on the cover and in every page footer.
 *
 * Sample mode (free preview): sample names, a SAMPLE watermark on every
 * page, and the paid sections drawn as hidden placeholders (the paid text
 * is not in the browser at that point).
 */
import { drawStarMark, loadCardFonts, resolveFonts, roundRect, wrapLines, type CardFonts } from '@/src/features/shareCard/render';
import { ELEMENT_KEYS, dominantElements, firstNameOf, type DossierData, type ElementKey, type NameBreakdown } from './compute';
import type { DossierPaidContent } from './paidContent';
import { buildPdf, type PdfPageImage } from './pdf';

export const PAGE_W = 1240;
export const PAGE_H = 1754;
export const PAGE_COUNT = 6;
const M = 96; // side margin
const HEADER_H = 128;
const FOOTER_TOP = PAGE_H - 170;

export type DossierLang = 'en' | 'fr' | 'ar' | 'ur';

/** The public strings the pages use (t.dossier plus the reviewed card label). */
export interface DossierStrings {
  title: string;
  shortName: string;
  sampleBadge: string;
  hiddenSection: string;
  disclaimer: string;
  systemUsed: string;
  maghribi: string;
  mashriqi: string;
  generatedOn: string;
  name1: string;
  name2: string;
  breakdownTitle: string;
  kabirTotal: string;
  conventionNote: string;
  numberTitle: string;
  working: string;
  themeLabel: string;
  elementsTitle: string;
  elementsNote: string;
  temperamentTitle: string;
  mostPresent: string;
  letters: string;
  elementNames: Record<ElementKey, string>;
  promptsTitle: string;
  page: string;
  /** shareCard.soulNumber: "Abjad comparison number {n}" (reviewed, Sprint 1). */
  soulNumber: string;
}

export interface DossierRenderModel {
  lang: DossierLang;
  s: DossierStrings;
  data: DossierData;
  /** null in the free preview: paid sections are drawn as hidden placeholders. */
  content: DossierPaidContent | null;
  sample: boolean;
  includeNames: boolean;
  date: Date;
}

const COLORS = {
  ink: '#0F172A',
  body: '#334155',
  muted: '#64748B',
  line: '#E2E8F0',
  accent: '#6D28D9',
  indigo: '#312E81',
  amberBg: '#FFFBEB',
  amberLine: '#FCD34D',
  amberInk: '#78350F',
};
const ELEMENT_COLORS: Record<ElementKey, string> = { fire: '#EA580C', air: '#0284C7', water: '#2563EB', earth: '#65A30D' };

const LOCALE: Record<DossierLang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-u-nu-latn', ur: 'ur-PK-u-nu-latn' };

export const fill = (tpl: string, vars: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));

class Pen {
  y = HEADER_H + 70;
  readonly rtl: boolean;
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly fonts: CardFonts,
    readonly lang: DossierLang,
  ) {
    this.rtl = lang === 'ar' || lang === 'ur';
    ctx.direction = this.rtl ? 'rtl' : 'ltr';
  }
  font(size: number, weight = 400, family = this.fonts.main) {
    this.ctx.font = `${weight} ${size}px ${family}`;
  }
  /** Start x and alignment for a line in the content column. */
  get startX() {
    return this.rtl ? PAGE_W - M : M;
  }
  get align(): CanvasTextAlign {
    return this.rtl ? 'right' : 'left';
  }
  lineHeight(size: number) {
    return Math.round(size * this.fonts.lineFactor);
  }
  /** Wrapped paragraph in the content column (or a narrower box). Returns lines drawn. */
  text(str: string, opts: { size: number; weight?: number; color?: string; maxLines?: number; width?: number; x?: number; center?: boolean; family?: string; gapAfter?: number }) {
    const { ctx } = this;
    const { size, weight = 400, color = COLORS.body, maxLines = 12, width = PAGE_W - 2 * M, center = false, gapAfter = 0 } = opts;
    this.font(size, weight, opts.family);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = center ? 'center' : this.align;
    const x = center ? PAGE_W / 2 : opts.x ?? this.startX;
    const lines = wrapLines((t) => ctx.measureText(t).width, str, width, maxLines);
    const lh = this.lineHeight(size);
    for (const line of lines) {
      this.y += lh;
      ctx.fillText(line, x, this.y - Math.round(lh * 0.28));
    }
    this.y += gapAfter;
    return lines.length;
  }
  heading(str: string, size = 44) {
    this.text(str, { size, weight: 700, color: COLORS.ink, maxLines: 2, gapAfter: 14 });
    this.rule();
  }
  rule() {
    const { ctx } = this;
    ctx.fillStyle = COLORS.line;
    ctx.fillRect(M, this.y, PAGE_W - 2 * M, 2);
    this.y += 28;
  }
  /** Placeholder for a paid section in the free preview. */
  hidden(label: string, lines = 4) {
    const { ctx } = this;
    const h = 60 + lines * 34;
    ctx.fillStyle = '#F1F5F9';
    roundRect(ctx, M, this.y, PAGE_W - 2 * M, h, 18);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    for (let i = 0; i < lines; i++) {
      const w = (PAGE_W - 2 * M - 80) * (i === lines - 1 ? 0.55 : 1 - (i % 2) * 0.12);
      roundRect(ctx, this.rtl ? PAGE_W - M - 40 - w : M + 40, this.y + 30 + i * 34, w, 16, 8);
      ctx.fill();
    }
    const yy = this.y;
    this.y = yy + h / 2 - this.lineHeight(26) / 2 - 4;
    // Label on a white pill in the middle.
    this.font(26, 700);
    const tw = ctx.measureText(label).width + 48;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, PAGE_W / 2 - tw / 2, yy + h / 2 - 28, tw, 56, 28);
    ctx.fill();
    this.text(label, { size: 26, weight: 700, color: COLORS.accent, center: true, maxLines: 1 });
    this.y = yy + h + 28;
  }
}

function drawFrame(pen: Pen, m: DossierRenderModel, index: number) {
  const { ctx } = pen;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Header band in the site's indigo -> purple.
  const g = ctx.createLinearGradient(0, 0, PAGE_W, HEADER_H);
  g.addColorStop(0, '#1E1B4B');
  g.addColorStop(1, '#5B21B6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PAGE_W, HEADER_H);
  const starX = pen.rtl ? PAGE_W - M - 64 : M;
  drawStarMark(ctx, starX, 32, 64);
  pen.font(34, 700);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = pen.rtl ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.lang === 'ar' || m.lang === 'ur' ? 'أسرار · Asrār' : 'Asrār', pen.rtl ? starX - 22 : starX + 86, HEADER_H / 2);
  pen.font(26, 400);
  ctx.textAlign = pen.rtl ? 'left' : 'right';
  ctx.fillStyle = '#E0E7FF';
  ctx.fillText(m.sample ? `${m.s.sampleBadge} · asrar.app` : 'asrar.app', pen.rtl ? M : PAGE_W - M, HEADER_H / 2);
  ctx.textBaseline = 'alphabetic';

  // Footer: disclaimer on every page, page number.
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(M, FOOTER_TOP, PAGE_W - 2 * M, 2);
  const y0 = pen.y;
  pen.y = FOOTER_TOP + 8;
  pen.text(m.s.disclaimer, { size: 24, weight: 700, color: COLORS.amberInk, center: true, maxLines: 2 });
  pen.text(`${fill(m.s.page, { n: index + 1, total: PAGE_COUNT })} · asrar.app`, { size: 22, color: COLORS.muted, center: true, maxLines: 1 });
  pen.y = y0;
}

function drawSampleWatermark(pen: Pen, label: string) {
  const { ctx } = pen;
  ctx.save();
  ctx.translate(PAGE_W / 2, PAGE_H / 2);
  ctx.rotate(-Math.PI / 5);
  ctx.globalAlpha = 0.1;
  pen.font(220, 700);
  ctx.fillStyle = COLORS.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

const systemName = (m: DossierRenderModel) => (m.data.system === 'Mashriqi' ? m.s.mashriqi : m.s.maghribi);
const personLabel = (m: DossierRenderModel, i: 1 | 2) => {
  const p = i === 1 ? m.data.person1 : m.data.person2;
  const label = i === 1 ? m.s.name1 : m.s.name2;
  return m.includeNames ? `${label}: ${firstNameOf(p.name)}` : label;
};

function pageCover(pen: Pen, m: DossierRenderModel) {
  const { ctx } = pen;
  pen.y = HEADER_H + 190;
  pen.text(m.s.shortName, { size: 30, weight: 700, color: COLORS.accent, center: true, maxLines: 1, gapAfter: 18 });
  pen.text(m.s.title, { size: 60, weight: 700, color: COLORS.ink, center: true, maxLines: 4, width: PAGE_W - 2 * M - 40, gapAfter: 40 });
  // Ornament
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(PAGE_W / 2 - 80, pen.y, 160, 4);
  pen.y += 70;

  if (m.includeNames) {
    const a = m.data.person1;
    const b = m.data.person2;
    pen.text(`${firstNameOf(a.name)}  ·  ${firstNameOf(b.name)}`, { size: 52, weight: 700, color: COLORS.indigo, center: true, maxLines: 2 });
    const arabic = `${firstNameOf(a.arabic)}  ·  ${firstNameOf(b.arabic)}`;
    if (arabic.replace(/[\s·]/g, '') !== `${firstNameOf(a.name)}${firstNameOf(b.name)}`.replace(/\s/g, '')) {
      pen.text(arabic, { size: 56, weight: 700, color: COLORS.indigo, center: true, maxLines: 1, family: pen.fonts.arabic });
    }
    pen.y += 40;
  }
  pen.text(fill(m.s.systemUsed, { system: systemName(m) }), { size: 32, color: COLORS.body, center: true, maxLines: 1, gapAfter: 8 });
  const date = new Intl.DateTimeFormat(LOCALE[m.lang], { dateStyle: 'long' }).format(m.date);
  pen.text(fill(m.s.generatedOn, { date }), { size: 30, color: COLORS.muted, center: true, maxLines: 1 });

  // Disclaimer box
  const boxY = FOOTER_TOP - 300;
  ctx.fillStyle = COLORS.amberBg;
  roundRect(ctx, M + 40, boxY, PAGE_W - 2 * M - 80, 200, 24);
  ctx.fill();
  ctx.strokeStyle = COLORS.amberLine;
  ctx.lineWidth = 3;
  ctx.stroke();
  pen.y = boxY + 40;
  pen.text(m.s.disclaimer, { size: 36, weight: 700, color: COLORS.amberInk, center: true, maxLines: 3, width: PAGE_W - 2 * M - 160 });
}

function letterGrid(pen: Pen, m: DossierRenderModel, p: NameBreakdown, scale: number) {
  const { ctx } = pen;
  const cw = Math.round(128 * scale);
  const ch = Math.round(150 * scale);
  const gap = Math.round(14 * scale);
  const perRow = Math.max(1, Math.floor((PAGE_W - 2 * M + gap) / (cw + gap)));
  // Arabic names read right to left, whatever the page language.
  p.letters.forEach((l, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const x = PAGE_W - M - (col + 1) * cw - col * gap;
    const y = pen.y + row * (ch + gap);
    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, x, y, cw, ch, 16 * scale);
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ink;
    ctx.font = `700 ${Math.round(58 * scale)}px ${pen.fonts.arabic}`;
    ctx.direction = 'rtl';
    ctx.fillText(l.letter, x + cw / 2, y + 66 * scale);
    ctx.direction = pen.rtl ? 'rtl' : 'ltr';
    ctx.font = `700 ${Math.round(30 * scale)}px ${pen.fonts.main}`;
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(String(l.value), x + cw / 2, y + 104 * scale);
    if (l.element) {
      ctx.font = `400 ${Math.round(20 * scale)}px ${pen.fonts.main}`;
      ctx.fillStyle = ELEMENT_COLORS[l.element];
      ctx.fillText(m.s.elementNames[l.element], x + cw / 2, y + 136 * scale);
    }
  });
  const rows = Math.ceil(p.letters.length / perRow) || 1;
  pen.y += rows * (ch + gap) + 10;
}

function pageBreakdown(pen: Pen, m: DossierRenderModel) {
  pen.heading(m.s.breakdownTitle);
  const people: [NameBreakdown, 1 | 2][] = [
    [m.data.person1, 1],
    [m.data.person2, 2],
  ];
  // Shrink the letter tiles for long names so both fit on the page.
  const perRow = 7;
  const rows = people.reduce((s, [p]) => s + Math.max(1, Math.ceil(p.letters.length / perRow)), 0);
  const available = FOOTER_TOP - pen.y - 2 * 190 - 160;
  const scale = Math.max(0.55, Math.min(1, available / (rows * 164)));
  for (const [p, i] of people) {
    pen.text(m.includeNames ? `${personLabel(m, i)} (${p.arabic})` : personLabel(m, i), { size: 34, weight: 700, color: COLORS.indigo, maxLines: 1, gapAfter: 12 });
    letterGrid(pen, m, p, scale);
    pen.text(fill(m.s.kabirTotal, { n: p.kabir }), { size: 32, weight: 700, color: COLORS.ink, maxLines: 1, gapAfter: 30 });
  }
  pen.text(fill(m.s.conventionNote, { system: systemName(m) }), { size: 24, color: COLORS.muted, maxLines: 3 });
}

function pageNumber(pen: Pen, m: DossierRenderModel) {
  const { ctx } = pen;
  pen.heading(m.s.numberTitle);
  const cy = pen.y + 150;
  const g = ctx.createLinearGradient(PAGE_W / 2 - 140, cy - 140, PAGE_W / 2 + 140, cy + 140);
  g.addColorStop(0, '#4F46E5');
  g.addColorStop(1, '#9333EA');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(PAGE_W / 2, cy, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 150px ${pen.fonts.main}`;
  ctx.fillText(String(m.data.number), PAGE_W / 2, cy + 6);
  ctx.textBaseline = 'alphabetic';
  pen.y = cy + 180;
  pen.text(fill(m.s.soulNumber, { n: m.data.number }), { size: 40, weight: 700, color: COLORS.ink, center: true, maxLines: 2, gapAfter: 10 });
  pen.text(fill(m.s.working, { k1: m.data.person1.kabir, k2: m.data.person2.kabir, sum: m.data.sum, n: m.data.number }), {
    size: 28,
    color: COLORS.muted,
    center: true,
    maxLines: 3,
    gapAfter: 50,
  });
  pen.text(m.s.themeLabel, { size: 30, weight: 700, color: COLORS.accent, maxLines: 1, gapAfter: 8 });
  if (m.content) {
    pen.text(m.content.theme.title, { size: 44, weight: 700, color: COLORS.ink, maxLines: 2, gapAfter: 12 });
    pen.text(m.content.theme.body, { size: 32, color: COLORS.body, maxLines: 12 });
  } else pen.hidden(m.s.hiddenSection, 6);
}

function pageElements(pen: Pen, m: DossierRenderModel) {
  const { ctx } = pen;
  pen.heading(m.s.elementsTitle);
  const sep = m.lang === 'ar' || m.lang === 'ur' ? '، ' : ', ';
  for (const [p, i] of [
    [m.data.person1, 1],
    [m.data.person2, 2],
  ] as [NameBreakdown, 1 | 2][]) {
    pen.text(personLabel(m, i), { size: 34, weight: 700, color: COLORS.indigo, maxLines: 1, gapAfter: 16 });
    const total = Math.max(1, ELEMENT_KEYS.reduce((s, k) => s + p.elements[k], 0));
    const labelW = 200;
    const barMax = PAGE_W - 2 * M - labelW - 140;
    for (const k of ELEMENT_KEYS) {
      const y = pen.y;
      pen.font(28, 700);
      ctx.fillStyle = ELEMENT_COLORS[k];
      ctx.textAlign = pen.align;
      ctx.fillText(m.s.elementNames[k], pen.startX, y + 34);
      // Zero letters: the empty track only (a bar narrower than its radius would loop).
      const w = p.elements[k] > 0 ? Math.max(32, Math.round((barMax * p.elements[k]) / total)) : 0;
      const bx = pen.rtl ? PAGE_W - M - labelW - w : M + labelW;
      ctx.fillStyle = '#F1F5F9';
      roundRect(ctx, pen.rtl ? PAGE_W - M - labelW - barMax : M + labelW, y + 10, barMax, 32, 16);
      ctx.fill();
      if (w > 0) {
        ctx.fillStyle = ELEMENT_COLORS[k];
        roundRect(ctx, bx, y + 10, w, 32, 16);
        ctx.fill();
      }
      pen.font(26, 400);
      ctx.fillStyle = COLORS.body;
      ctx.textAlign = pen.rtl ? 'left' : 'right';
      ctx.fillText(fill(m.s.letters, { n: p.elements[k] }), pen.rtl ? M : PAGE_W - M, y + 36);
      pen.y += 58;
    }
    const dom = dominantElements(p.elements).map((k) => m.s.elementNames[k]).join(sep);
    if (dom) pen.text(fill(m.s.mostPresent, { elements: dom }), { size: 28, weight: 700, color: COLORS.ink, maxLines: 1 });
    pen.y += 40;
  }
  pen.text(m.s.elementsNote, { size: 26, color: COLORS.muted, maxLines: 5 });
}

function pageTemperaments(pen: Pen, m: DossierRenderModel) {
  pen.heading(m.s.temperamentTitle);
  for (const k of ELEMENT_KEYS) {
    pen.text(m.s.elementNames[k], { size: 34, weight: 700, color: ELEMENT_COLORS[k], maxLines: 1, gapAfter: 6 });
    if (m.content) {
      pen.text(m.content.elements[k].temperament, { size: 30, color: COLORS.body, maxLines: 4, gapAfter: 6 });
      pen.text(m.content.elements[k].reflection, { size: 30, weight: 700, color: COLORS.indigo, maxLines: 3, gapAfter: 34 });
    } else pen.hidden(m.s.hiddenSection, 2);
  }
}

function pagePrompts(pen: Pen, m: DossierRenderModel) {
  const { ctx } = pen;
  pen.heading(m.s.promptsTitle);
  if (!m.content) {
    pen.hidden(m.s.hiddenSection, 8);
    pen.hidden(m.s.hiddenSection, 4);
    return;
  }
  m.content.prompts.forEach((q, i) => {
    pen.text(`${i + 1}. ${q}`, { size: 30, color: COLORS.body, maxLines: 4, gapAfter: 18 });
  });
  pen.y += 20;
  // Reminder box
  const top = pen.y;
  const lines = wrapLines((t) => {
    pen.font(30);
    return ctx.measureText(t).width;
  }, m.content.reminder.body, PAGE_W - 2 * M - 80, 12).length;
  const h = 40 + pen.lineHeight(36) + lines * pen.lineHeight(30) + 40;
  ctx.fillStyle = '#EEF2FF';
  roundRect(ctx, M, top, PAGE_W - 2 * M, Math.min(h, FOOTER_TOP - top - 20), 24);
  ctx.fill();
  pen.y = top + 30;
  const x = pen.rtl ? PAGE_W - M - 40 : M + 40;
  pen.text(m.content.reminder.title, { size: 36, weight: 700, color: COLORS.indigo, maxLines: 1, x, width: PAGE_W - 2 * M - 80, gapAfter: 6 });
  pen.text(m.content.reminder.body, { size: 30, color: COLORS.body, maxLines: 12, x, width: PAGE_W - 2 * M - 80 });
}

const PAGES = [pageCover, pageBreakdown, pageNumber, pageElements, pageTemperaments, pagePrompts];

export function drawDossierPage(canvas: HTMLCanvasElement, m: DossierRenderModel, index: number, fonts: CardFonts, scale = 1) {
  canvas.width = Math.round(PAGE_W * scale);
  canvas.height = Math.round(PAGE_H * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const pen = new Pen(ctx, fonts, m.lang);
  drawFrame(pen, m, index);
  if (m.sample) drawSampleWatermark(pen, m.s.sampleBadge);
  pen.y = HEADER_H + 70;
  PAGES[index](pen, m);
}

async function prepareFonts(m: DossierRenderModel): Promise<CardFonts> {
  const fonts = resolveFonts(m.lang);
  await loadCardFonts(fonts, [m.s.title, m.s.disclaimer, m.data.person1.arabic, m.data.person2.arabic, m.content?.theme.body ?? '']);
  return fonts;
}

/** Small JPEG data URLs of every page, for the preview dialog (CSP allows img-src data:). */
export async function renderDossierPreview(m: DossierRenderModel, scale = 0.5): Promise<string[]> {
  const fonts = await prepareFonts(m);
  const canvas = document.createElement('canvas');
  const out: string[] = [];
  for (let i = 0; i < PAGE_COUNT; i++) {
    drawDossierPage(canvas, m, i, fonts, scale);
    out.push(canvas.toDataURL('image/jpeg', 0.82));
  }
  return out;
}

function canvasJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) return reject(new Error('toBlob failed'));
        b.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)), reject);
      },
      'image/jpeg',
      quality,
    );
  });
}

/** The full PDF as a Blob. Built entirely in the browser. */
export async function renderDossierPdf(m: DossierRenderModel): Promise<Blob> {
  const fonts = await prepareFonts(m);
  const canvas = document.createElement('canvas');
  const pages: PdfPageImage[] = [];
  for (let i = 0; i < PAGE_COUNT; i++) {
    drawDossierPage(canvas, m, i, fonts, 1);
    pages.push({ jpeg: await canvasJpeg(canvas, 0.9), width: canvas.width, height: canvas.height });
  }
  const bytes = buildPdf(pages);
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}

export const DOSSIER_FILE_NAME = 'asrar-abjad-dossier.pdf';
