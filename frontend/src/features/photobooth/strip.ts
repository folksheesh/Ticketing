import { EVENT, formatEventDate } from '../../constants/event';
import { bloomBorder, pageDecor, photoDecor } from './decor';

export type Motif = 'neon' | 'sunny' | 'mint' | 'night';
export interface Template {
  id: string;
  name: string;
  /** Glyph shown on the picker chip and in the camera overlay. */
  glyph: string;
  /** Emoji decorations shown around the live camera preview. */
  emoji: string[];
  motif: Motif;
  bg: string;
  panel: string;
  text: string;
  accent: string;
  accent2: string;
}

/** Themes: each one changes the whole frame (pattern, borders, ornaments), not just the colour. */
export const TEMPLATES: Template[] = [
  { id: 'neon', emoji: ['💥', '⭐', '💖', '⚡'], name: 'Neon', glyph: '✦', motif: 'neon', bg: '#5b2bf0', panel: '#fff4e2', text: '#fff4e2', accent: '#ff4f9a', accent2: '#ffd23f' },
  { id: 'sunny', emoji: ['🌼', '🌸', '🍃', '🐝'], name: 'Sunny', glyph: '☀', motif: 'sunny', bg: '#ffd23f', panel: '#ffffff', text: '#170f2e', accent: '#ff4f9a', accent2: '#5b2bf0' },
  { id: 'mint', emoji: ['🎈', '🎀', '🎵', '🎉'], name: 'Mint', glyph: '♪', motif: 'mint', bg: '#3ef0c8', panel: '#fff4e2', text: '#170f2e', accent: '#5b2bf0', accent2: '#ff4f9a' },
  { id: 'night', emoji: ['🪩', '✨', '💜', '🌙'], name: 'Midnight', glyph: '★', motif: 'night', bg: '#170f2e', panel: '#fff4e2', text: '#fff4e2', accent: '#ff4f9a', accent2: '#3ef0c8' },
];

export type LayoutId = 'strip' | 'grid' | 'polaroid' | 'film' | 'poster';
export interface Layout { id: LayoutId; name: string; shots: number; hint: string }

/** Frame layouts: each one is a different composition, not just a recolour. */
export const LAYOUTS: Layout[] = [
  { id: 'strip', name: 'Strip', shots: 4, hint: '4 foto vertikal' },
  { id: 'grid', name: 'Kartu pos', shots: 4, hint: 'Grid 2×2' },
  { id: 'polaroid', name: 'Polaroid', shots: 4, hint: 'Tempel miring' },
  { id: 'film', name: 'Film', shots: 4, hint: 'Roll bioskop' },
  { id: 'poster', name: 'Poster', shots: 1, hint: '1 foto besar' },
];

export const SHOT_W = 800;
export const SHOT_H = 600;
const INK = '#170f2e';
const DISPLAY = 'Anton, Impact, sans-serif';
const SERIF = 'italic 60px "Instrument Serif", Georgia, serif';

/** Center-crop the live video to 4:3 and mirror it . */
export function grabFrame(video: HTMLVideoElement, mirror = true): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = SHOT_W;
  c.height = SHOT_H;
  const ctx = c.getContext('2d')!;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const target = SHOT_W / SHOT_H;
  let sw = vw;
  let sh = vh;
  if (vw / vh > target) sw = vh * target;
  else sh = vw / target;
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;
  if (mirror) { ctx.translate(SHOT_W, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, SHOT_W, SHOT_H);
  return c;
}

// ── drawing helpers ────────────────────────────────────────────────────────

type Ctx = CanvasRenderingContext2D;

/** Draw `img` into the box with object-fit: cover. */
export interface Slot { m: [number, number, number, number, number, number]; w: number; h: number }
let recorder: Slot[] | null = null;
let holeMode = false;

/** Draw `img` into the box with object-fit: cover. In preview mode it punches a transparent hole instead. */
function cover(ctx: Ctx, img: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  if (recorder) {
    const t = ctx.getTransform();
    recorder.push({ m: [t.a, t.b, t.c, t.d, t.e + t.a * x + t.c * y, t.f + t.b * x + t.d * y], w, h });
  }
  if (holeMode) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }
  const ir = img.width / img.height;
  const br = w / h;
  let sw = img.width, sh = img.height;
  if (ir > br) sw = img.height * br; else sh = img.width / br;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.28;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function rng(seed: number) {
  let v = seed >>> 0;
  return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 4294967296; };
}

function bg(ctx: Ctx, W: number, H: number, t: Template) {
  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);
  const r = rng(t.id.length * 97 + 13);
  ctx.save();
  if (t.motif === 'neon') {
    ctx.fillStyle = t.text; ctx.globalAlpha = 0.07;
    for (let x = -H; x < W; x += 130) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 60 + H, H); ctx.lineTo(x + H, H); ctx.fill(); }
    ctx.globalAlpha = 0.09;
    for (let y = 14; y < H; y += 34) for (let x = 14 + ((y / 34) % 2) * 17; x < W; x += 34) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 30; i++) sparkle(ctx, r() * W, r() * H, 8 + r() * 16, i % 2 ? t.accent : t.accent2);
  } else if (t.motif === 'sunny') {
    ctx.translate(W / 2, H * 0.28);
    ctx.fillStyle = t.panel; ctx.globalAlpha = 0.28;
    for (let i = 0; i < 26; i++) { ctx.rotate((Math.PI * 2) / 26); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(H * 1.2, -50); ctx.lineTo(H * 1.2, 50); ctx.closePath(); if (i % 2) ctx.fill(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = t.accent; ctx.lineWidth = 8; ctx.globalAlpha = 0.28;
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * H, 26 + r() * 60, 0, 7); ctx.stroke(); }
  } else if (t.motif === 'mint') {
    ctx.strokeStyle = t.text; ctx.lineWidth = 5; ctx.globalAlpha = 0.1;
    for (let y = 60; y < H; y += 130) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin(x / 55 + y) * 22); ctx.stroke(); }
    ctx.fillStyle = t.text; ctx.globalAlpha = 0.18; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 34; i++) { ctx.save(); ctx.translate(r() * W, r() * H); ctx.rotate((r() - 0.5) * 1.2); ctx.font = `${48 + r() * 50}px serif`; ctx.fillText('♪♫♩♬'[i % 4], 0, 0); ctx.restore(); }
  } else {
    const g = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.35, H * 0.8);
    g.addColorStop(0, 'rgba(255,79,154,0.28)'); g.addColorStop(1, 'rgba(23,15,46,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 150; i++) { ctx.globalAlpha = 0.2 + r() * 0.7; ctx.beginPath(); ctx.arc(r() * W, r() * H, 1 + r() * 3, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 9; i++) sparkle(ctx, r() * W, r() * H, 10 + r() * 16, i % 2 ? t.accent : t.accent2);
    // moon
    ctx.globalAlpha = 1; ctx.fillStyle = t.accent2; ctx.beginPath(); ctx.arc(W - 120, 120, 54, 0, 7); ctx.fill();
    ctx.fillStyle = t.bg; ctx.beginPath(); ctx.arc(W - 100, 105, 50, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/** Whole-picture border, one style per theme. */
function outer(ctx: Ctx, W: number, H: number, t: Template) {
  ctx.save();
  ctx.lineJoin = 'round';
  if (t.motif === 'neon') {
    ctx.strokeStyle = t.text; ctx.lineWidth = 5; ctx.setLineDash([22, 16]);
    ctx.strokeRect(30, 30, W - 60, H - 60);
  } else if (t.motif === 'sunny') {
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(18, 18, W - 36, H - 36, 46); ctx.stroke();
    ctx.strokeStyle = t.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(34, 34, W - 68, H - 68, 34); ctx.stroke();
  } else if (t.motif === 'mint') {
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.lineWidth = 3; ctx.strokeRect(38, 38, W - 76, H - 76);
    for (const [cx, cy] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) { ctx.fillStyle = t.accent2; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill(); ctx.stroke(); }
  } else {
    ctx.shadowColor = t.accent; ctx.shadowBlur = 24; ctx.strokeStyle = t.accent; ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.shadowColor = t.accent2; ctx.strokeStyle = t.accent2; ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, W - 84, H - 84);
  }
  ctx.restore();
}

function logo(ctx: Ctx, cx: number, baseline: number, size: number, t: Template) {
  ctx.save();
  ctx.font = `${size}px ${DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  const a = ctx.measureText('NEO').width;
  const b = ctx.measureText('20').width;
  const x0 = cx - (a + b) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = t.text;
  ctx.fillText('NEO', x0, baseline);
  ctx.fillStyle = t.accent;
  ctx.fillText('20', x0 + a, baseline);
  ctx.restore();
}

function centered(ctx: Ctx, text: string, x: number, y: number, font: string, color: string, alpha = 1) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Footer text on a solid plate. Draw it after `pageDecor` so no ornament can cover the words. */
function footer(ctx: Ctx, W: number, top: number, t: Template, compact = false) {
  const lines: [string, string, number, number][] = [
    ['Nyanyi seolah di kamar mandi.', SERIF, compact ? 64 : 92, 1],
    [formatEventDate().toUpperCase(), `42px ${DISPLAY}`, compact ? 118 : 150, 1],
    [`${EVENT.venue.name} · ${EVENT.venue.area}`, '600 28px system-ui, sans-serif', compact ? 158 : 194, 0.9],
  ];
  const widest = Math.max(...lines.map(([text, font]) => { ctx.font = font; return ctx.measureText(text).width; }));
  const pw = Math.min(W - 100, widest + 56);
  const py = top + lines[0][2] - 58;
  const ph = lines[2][2] - lines[0][2] + 76;
  ctx.save();
  ctx.fillStyle = t.bg;
  ctx.beginPath();
  ctx.roundRect((W - pw) / 2, py, pw, ph, 24);
  ctx.fill();
  ctx.strokeStyle = t.text;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  for (const [text, font, dy, alpha] of lines) centered(ctx, text, W / 2, top + dy, font, t.text, alpha);
}

function tape(ctx: Ctx, x: number, y: number, rot: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-60, -18, 120, 36);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#fff';
  ctx.fillRect(-60, -18, 120, 10);
  ctx.restore();
}

function framed(ctx: Ctx, img: HTMLCanvasElement, x: number, y: number, w: number, h: number, t: Template, border = 10, shadow = 12, idx = 0) {
  bloomBorder(ctx, x, y, w, h, t, border + 30);
  const m = t.motif;
  if (m === 'sunny') {
    const R = 26;
    ctx.fillStyle = t.panel; ctx.beginPath(); ctx.roundRect(x - border, y - border, w + border * 2, h + border * 2, R); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, R - 10); ctx.clip(); cover(ctx, img, x, y, w, h); ctx.restore();
  } else if (m === 'night') {
    ctx.fillStyle = '#0d0a16'; ctx.fillRect(x - border, y - border, w + border * 2, h + border * 2);
    ctx.strokeStyle = t.accent2; ctx.lineWidth = 4; ctx.strokeRect(x - border, y - border, w + border * 2, h + border * 2);
    cover(ctx, img, x, y, w, h);
  } else {
    ctx.fillStyle = INK; ctx.fillRect(x + shadow, y + shadow, w + border * 2, h + border * 2);
    ctx.fillStyle = t.panel; ctx.fillRect(x - border, y - border, w + border * 2, h + border * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(x - border, y - border, w + border * 2, h + border * 2);
    cover(ctx, img, x, y, w, h);
  }
  photoDecor(ctx, x - border, y - border, w + border * 2, h + border * 2, t, idx);
}

function badge(ctx: Ctx, n: number, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `38px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(n), x, y + 14);
}

// ── layouts ────────────────────────────────────────────────────────────────

function strip(ctx: Ctx, shots: HTMLCanvasElement[], t: Template, W: number, H: number) {
  const pad = 96, cellW = W - pad * 2, cellH = Math.round(cellW * 0.75), gap = 76, headH = 300;
  bg(ctx, W, H, t);
  outer(ctx, W, H, t);
  shots.forEach((s, i) => {
    const y = headH + i * (cellH + gap);
    framed(ctx, s, pad, y, cellW, cellH, t, 10, 12, i);
    badge(ctx, i + 1, pad + 30, y + cellH - 30, i % 2 ? t.accent2 : t.accent);
  });
  pageDecor(ctx, W, H, t, 250);
  logo(ctx, W / 2, 170, 170, t);
  centered(ctx, 'KARAOKE  DAY  PHOTOBOOTH', W / 2, 232, `48px ${DISPLAY}`, t.text);
  footer(ctx, W, H - 250, t);
}

function grid(ctx: Ctx, shots: HTMLCanvasElement[], t: Template, W: number, H: number) {
  bg(ctx, W, H, t);
  outer(ctx, W, H, t);
  logo(ctx, W / 2, 190, 170, t);
  centered(ctx, 'GREETINGS FROM KARAOKE DAY', W / 2, 250, `46px ${DISPLAY}`, t.text);
  const pad = 120, gap = 84, cell = (W - pad * 2 - gap) / 2, top = 360;
  shots.forEach((s, i) => {
    const x = pad + (i % 2) * (cell + gap);
    const y = top + Math.floor(i / 2) * (cell + gap);
    framed(ctx, s, x, y, cell, cell, t, 12, 14, i);
    if (i === 0) tape(ctx, x + 20, y - 6, -0.5, t.accent2);
    if (i === 1) tape(ctx, x + cell - 20, y - 6, 0.5, t.accent);
    if (i === 2) tape(ctx, x + 20, y + cell + 6, 0.45, t.accent);
    if (i === 3) tape(ctx, x + cell - 20, y + cell + 6, -0.45, t.accent2);
  });
  // stamp
  ctx.save();
  ctx.translate(W - 150, 130); ctx.rotate(0.25);
  ctx.strokeStyle = t.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 66, 0, 7); ctx.stroke();
  ctx.fillStyle = t.accent; ctx.font = `28px ${DISPLAY}`; ctx.textAlign = 'center';
  ctx.fillText('NEO20', 0, -4); ctx.fillText('22·12', 0, 30);
  ctx.restore();
  pageDecor(ctx, W, H, t, 320);
  footer(ctx, W, H - 250, t, true);
}

function polaroid(ctx: Ctx, shots: HTMLCanvasElement[], t: Template, W: number, H: number) {
  bg(ctx, W, H, t);
  outer(ctx, W, H, t);
  logo(ctx, W / 2, 190, 170, t);
  centered(ctx, 'MEMORIES · KARAOKE DAY', W / 2, 250, `46px ${DISPLAY}`, t.text);
  const pw = 470, ph = 560, photo = 410;
  const spots: [number, number, number][] = [[W / 2 - 250, 620, -0.1], [W / 2 + 250, 600, 0.08], [W / 2 - 240, 1180, 0.07], [W / 2 + 250, 1200, -0.08]];
  shots.forEach((s, i) => {
    const [cx, cy, rot] = spots[i];
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';
    cover(ctx, s, -photo / 2, -ph / 2 + 30, photo, photo);
    ctx.strokeStyle = 'rgba(23,15,46,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(-photo / 2, -ph / 2 + 30, photo, photo);
    centered(ctx, `#NEO20 · ${String(i + 1).padStart(2, '0')}`, 0, ph / 2 - 40, `34px ${DISPLAY}`, INK);
    tape(ctx, 0, -ph / 2 + 4, i % 2 ? 0.12 : -0.1, i % 2 ? t.accent : t.accent2);
    ctx.restore();
  });
  pageDecor(ctx, W, H, t, 300);
  footer(ctx, W, H - 250, t, true);
}

function film(ctx: Ctx, shots: HTMLCanvasElement[], t: Template, W: number, H: number) {
  bg(ctx, W, H, t);
  outer(ctx, W, H, t);
  const fx = 90, fw = W - 180, top = 270;
  const frameW = fw - 150, frameH = Math.round(frameW * 0.75), gap = 40;
  const fh = shots.length * (frameH + gap) + gap;
  ctx.fillStyle = '#0d0a16';
  ctx.fillRect(fx, top, fw, fh);
  // sprocket holes
  ctx.fillStyle = t.bg;
  for (let y = top + 24; y < top + fh - 20; y += 52) {
    for (const hx of [fx + 22, fx + fw - 58]) {
      ctx.beginPath();
      ctx.roundRect(hx, y, 36, 28, 6);
      ctx.fill();
    }
  }
  shots.forEach((s, i) => {
    const y = top + gap + i * (frameH + gap);
    cover(ctx, s, fx + 75, y, frameW, frameH);
    ctx.strokeStyle = t.accent2; ctx.lineWidth = 3; ctx.strokeRect(fx + 75, y, frameW, frameH);
    ctx.fillStyle = t.accent2; ctx.font = '600 22px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`▶ ${i + 1}A`, fx + 84, y + frameH + 26);
    ctx.textAlign = 'right';
    ctx.fillText('NEO20 · 400', fx + 75 + frameW - 8, y + frameH + 26);
  });
  pageDecor(ctx, W, H, t, 270);
  logo(ctx, W / 2, 170, 150, t);
  centered(ctx, 'NOW SHOWING · KARAOKE DAY', W / 2, 226, `42px ${DISPLAY}`, t.text);
  footer(ctx, W, top + fh + 10, t, true);
}

function poster(ctx: Ctx, shots: HTMLCanvasElement[], t: Template, W: number, H: number) {
  bg(ctx, W, H, t);
  outer(ctx, W, H, t);
  // sunburst
  ctx.save();
  ctx.translate(W / 2, 780);
  ctx.fillStyle = t.accent; ctx.globalAlpha = 0.18;
  for (let i = 0; i < 18; i++) {
    ctx.rotate((Math.PI * 2) / 18);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1400, -90); ctx.lineTo(1400, 90); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const pw = W - 260, ph = Math.round(pw * 0.9), px = 130, py = 300;
  bloomBorder(ctx, px, py, pw, ph, t, 56);
  ctx.fillStyle = INK; ctx.fillRect(px + 18, py + 18, pw, ph);
  ctx.fillStyle = t.panel; ctx.fillRect(px - 22, py - 22, pw + 44, ph + 44);
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(px - 22, py - 22, pw + 44, ph + 44);
  cover(ctx, shots[0], px, py, pw, ph);
  photoDecor(ctx, px - 22, py - 22, pw + 44, ph + 44, t, 0);
  ctx.save(); ctx.translate(W / 2, 200); ctx.rotate(-0.03);
  logo(ctx, 0, 90, 260, t);
  ctx.restore();
  // ribbon
  ctx.save(); ctx.translate(W / 2, py + ph + 40); ctx.rotate(-0.03);
  ctx.fillStyle = t.accent2; ctx.fillRect(-W / 2 - 20, -46, W + 40, 92);
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(-W / 2 - 20, -46, W + 40, 92);
  centered(ctx, 'KARAOKE DAY ✦ KARAOKE DAY ✦ KARAOKE DAY', 0, 22, `56px ${DISPLAY}`, INK);
  ctx.restore();
  pageDecor(ctx, W, H, t, 280);
  footer(ctx, W, H - 300, t, true);
}

const SIZES: Record<LayoutId, [number, number]> = {
  strip: [900, 2910],
  grid: [1200, 1700],
  polaroid: [1200, 1760],
  film: [1000, 2760],
  poster: [1200, 1700],
};

/** Compose the final picture for a layout and theme. */
let previewQueue: Promise<unknown> = Promise.resolve();

async function render(shots: HTMLCanvasElement[], tpl: Template, layout: LayoutId) {
  try {
    await Promise.all([document.fonts.load(`150px Anton`), document.fonts.load('italic 50px "Instrument Serif"')]);
  } catch { /* system fonts */ }
  let [W, H] = SIZES[layout];
  if (layout === 'film') {
    const frameW = W - 180 - 150;
    const frameH = Math.round(frameW * 0.75);
    H = 270 + shots.length * (frameH + 40) + 40 + 10 + 200;
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  ({ strip, grid, polaroid, film, poster })[layout](ctx, shots, tpl, W, H);
  return { c, W, H };
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));

/** Compose the final picture for a layout and theme. */
export function composeStrip(shots: HTMLCanvasElement[], tpl: Template, layout: LayoutId): Promise<Blob> {
  const job = previewQueue.then(async () => {
    holeMode = false;
    recorder = null;
    const { c } = await render(shots, tpl, layout);
    return toBlob(c);
  });
  previewQueue = job.catch(() => undefined);
  return job;
}

export interface FramePreview { blob: Blob; slots: Slot[]; W: number; H: number }

/** The finished frame with empty (transparent) photo slots, plus where each slot sits. */
export function previewFrame(tpl: Template, layout: LayoutId, count: number): Promise<FramePreview> {
  // Calls share the slot recorder, so run them one after another.
  const job = previewQueue.then(async () => {
    const blank = document.createElement('canvas');
    blank.width = SHOT_W; blank.height = SHOT_H;
    const shots = Array.from({ length: count }, () => blank);
    const slots: Slot[] = [];
    recorder = slots;
    holeMode = true;
    try {
      const { c, W, H } = await render(shots, tpl, layout);
      return { blob: await toBlob(c), slots, W, H } as FramePreview;
    } finally {
      recorder = null;
      holeMode = false;
    }
  });
  previewQueue = job.catch(() => undefined);
  return job;
}
