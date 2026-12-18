import { EVENT, formatEventDate } from '../../constants/event';

export interface Template {
  id: string;
  name: string;
  bg: string;
  panel: string;
  text: string;
  accent: string;
  accent2: string;
}

export const TEMPLATES: Template[] = [
  { id: 'neon', name: 'Neon', bg: '#5b2bf0', panel: '#fff4e2', text: '#fff4e2', accent: '#ff4f9a', accent2: '#ffd23f' },
  { id: 'sunny', name: 'Sunny', bg: '#ffd23f', panel: '#ffffff', text: '#170f2e', accent: '#ff4f9a', accent2: '#5b2bf0' },
  { id: 'mint', name: 'Mint', bg: '#3ef0c8', panel: '#fff4e2', text: '#170f2e', accent: '#5b2bf0', accent2: '#ff4f9a' },
  { id: 'night', name: 'Midnight', bg: '#170f2e', panel: '#fff4e2', text: '#fff4e2', accent: '#ff4f9a', accent2: '#3ef0c8' },
];

export const SHOTS = 4;
export const SHOT_W = 800;
export const SHOT_H = 600;

const INK = '#170f2e';

/** Center-crop the live video to 4:3 and mirror it, like a selfie. */
export function grabFrame(video: HTMLVideoElement): HTMLCanvasElement {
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
  ctx.translate(SHOT_W, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, SHOT_W, SHOT_H);
  return c;
}

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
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

/** Lay the shots out as a vertical photo strip with the NEO20 template. */
export async function composeStrip(shots: HTMLCanvasElement[], tpl: Template): Promise<Blob> {
  try {
    await Promise.all([document.fonts.load('150px Anton'), document.fonts.load('italic 50px "Instrument Serif"')]);
  } catch { /* fall back to system fonts */ }

  const W = 900;
  const pad = 56;
  const cellW = W - pad * 2;
  const cellH = Math.round((cellW * SHOT_H) / SHOT_W);
  const gap = 38;
  const headH = 250;
  const footH = 250;
  const H = headH + shots.length * cellH + (shots.length - 1) * gap + footH;

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = tpl.bg;
  ctx.fillRect(0, 0, W, H);
  // halftone dots
  ctx.fillStyle = tpl.text;
  ctx.globalAlpha = 0.09;
  for (let y = 14; y < H; y += 34) for (let x = 14 + ((y / 34) % 2) * 17; x < W; x += 34) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;

  // header
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.font = '170px Anton, Impact, sans-serif';
  const neoW = ctx.measureText('NEO').width;
  const twoW = ctx.measureText('20').width;
  const startX = W / 2 - (neoW + twoW) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = tpl.text;
  ctx.fillText('NEO', startX, 170);
  ctx.fillStyle = tpl.accent;
  ctx.fillText('20', startX + neoW, 170);
  ctx.textAlign = 'center';
  ctx.fillStyle = tpl.text;
  ctx.font = '48px Anton, Impact, sans-serif';
  ctx.fillText('KARAOKE  DAY  PHOTOBOOTH', W / 2, 232);
  sparkle(ctx, 80, 90, 34, tpl.accent2);
  sparkle(ctx, W - 84, 150, 26, tpl.accent);
  sparkle(ctx, W - 150, 56, 16, tpl.accent2);

  // photos
  shots.forEach((shot, i) => {
    const x = pad;
    const y = headH + i * (cellH + gap);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 12, y + 12, cellW, cellH);
    ctx.fillStyle = tpl.panel;
    ctx.fillRect(x - 10, y - 10, cellW + 20, cellH + 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.strokeRect(x - 10, y - 10, cellW + 20, cellH + 20);
    ctx.drawImage(shot, x, y, cellW, cellH);
    // number badge
    ctx.fillStyle = i % 2 ? tpl.accent2 : tpl.accent;
    ctx.beginPath();
    ctx.arc(x + 4, y + 4, 34, 0, 7);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '38px Anton, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 4, y + 18);
  });

  // footer
  const fy = H - footH;
  ctx.fillStyle = tpl.text;
  ctx.textAlign = 'center';
  ctx.font = 'italic 64px "Instrument Serif", Georgia, serif';
  ctx.fillText('Nyanyi seolah di kamar mandi.', W / 2, fy + 100);
  ctx.font = '44px Anton, Impact, sans-serif';
  ctx.fillText(formatEventDate().toUpperCase(), W / 2, fy + 158);
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.globalAlpha = 0.85;
  ctx.fillText(`${EVENT.venue.name} · ${EVENT.venue.building}`, W / 2, fy + 202);
  ctx.globalAlpha = 1;
  sparkle(ctx, 90, fy + 150, 28, tpl.accent2);
  sparkle(ctx, W - 90, fy + 120, 36, tpl.accent);

  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
