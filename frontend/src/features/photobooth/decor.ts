/** Sticker-style decorations (flowers, balloons, bows, disco balls…) drawn with canvas paths. */
export type Ctx = CanvasRenderingContext2D;

export interface Palette {
  motif: 'neon' | 'sunny' | 'mint' | 'night';
  bg: string; panel: string; text: string; accent: string; accent2: string;
}

const INK = '#170f2e';
const GREEN = '#3fb36b';
const GREEN2 = '#2c9a58';

function rng(seed: number) {
  let v = seed >>> 0;
  return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 4294967296; };
}

function outline(ctx: Ctx, w = 5) {
  ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
}

export function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, center: string, rot = 0, n = 9) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.rotate((Math.PI * 2 * i) / n);
    ctx.beginPath(); ctx.ellipse(r * 0.64, 0, r * 0.4, r * 0.2, 0, 0, 7);
    ctx.fillStyle = petal; ctx.fill(); outline(ctx, Math.max(3, r / 16));
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, 7); ctx.fillStyle = center; ctx.fill(); outline(ctx, Math.max(3, r / 16));
  ctx.fillStyle = 'rgba(23,15,46,0.35)';
  for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16, r * 0.03, 0, 7); ctx.fill(); }
  ctx.restore();
}

export function leaf(ctx: Ctx, x: number, y: number, len: number, rot: number, color = GREEN) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fillStyle = color; ctx.fill(); outline(ctx, Math.max(3, len / 22));
  ctx.beginPath(); ctx.moveTo(len * 0.1, 0); ctx.lineTo(len * 0.85, 0); ctx.strokeStyle = GREEN2; ctx.lineWidth = Math.max(2, len / 40); ctx.stroke();
  ctx.restore();
}

export function starburst(ctx: Ctx, x: number, y: number, r: number, color: string, points = 12, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points; const rad = i % 2 ? r * 0.74 : r;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); outline(ctx, Math.max(3, r / 14));
  ctx.restore();
}

export function heart(ctx: Ctx, x: number, y: number, r: number, color: string, rot = 0, glow = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = r * 0.9; }
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, r * 0.1, -r * 0.8, -r * 0.95, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 0.8, -r * 0.95, r * 1.4, r * 0.1, 0, r * 0.9);
  ctx.fillStyle = color; ctx.fill();
  ctx.shadowColor = 'transparent';
  outline(ctx, Math.max(3, r / 9));
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.2, r * 0.17, r * 0.1, -0.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function bolt(ctx: Ctx, x: number, y: number, s: number, color: string, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath();
  [[8, -50], [-22, 6], [-2, 6], [-12, 50], [24, -10], [4, -10]].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 5 / s; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

export function bow(ctx: Ctx, x: number, y: number, s: number, color: string, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const lw = 5 / s;
  // tails
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(d * 30, 50, d * 46, 84); ctx.lineTo(d * 22, 74); ctx.lineTo(d * 12, 90); ctx.quadraticCurveTo(d * 8, 44, 0, 6);
    ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }
  // loops
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(d * 30, -52, d * 82, -46, d * 78, 0); ctx.bezierCurveTo(d * 82, 46, d * 30, 52, 0, 0);
    ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = lw; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d * 18, -4); ctx.quadraticCurveTo(d * 50, -26, d * 62, -4); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = INK;
  }
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = lw; ctx.stroke();
  ctx.restore();
}

export function balloon(ctx: Ctx, x: number, y: number, r: number, color: string, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  // string
  ctx.beginPath(); ctx.moveTo(0, r * 1.25); ctx.bezierCurveTo(-r * 0.5, r * 1.9, r * 0.5, r * 2.4, 0, r * 3.2);
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.5, r / 18); ctx.stroke();
  // body
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.2, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); outline(ctx, Math.max(3, r / 12));
  // knot
  ctx.beginPath(); ctx.moveTo(0, r * 1.2); ctx.lineTo(-r * 0.15, r * 1.38); ctx.lineTo(r * 0.15, r * 1.38); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); outline(ctx, Math.max(3, r / 14));
  // shine
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.14, r * 0.3, 0.5, 0, 7); ctx.fill();
  ctx.restore();
}

export function cloud(ctx: Ctx, x: number, y: number, s: number, color = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(-34, 8, 24, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(-8, -12, 30, Math.PI, Math.PI * 1.85); ctx.arc(30, 2, 24, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 5 / s; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

export function discoBall(ctx: Ctx, x: number, y: number, r: number, t: Palette) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x, y - r - 420); ctx.lineTo(x, y - r + 4); ctx.strokeStyle = t.text; ctx.lineWidth = 4; ctx.stroke();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b8b8d6'); g.addColorStop(1, '#5a5a82');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(23,15,46,0.45)'; ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(r * Math.cos((i * Math.PI) / 9)) + 0.1, r, 0, 0, 7); ctx.stroke(); }
  for (let j = -3; j <= 3; j++) { ctx.beginPath(); ctx.moveTo(x - r, y + (j * r) / 3.4); ctx.lineTo(x + r, y + (j * r) / 3.4); ctx.stroke(); }
  const rg = rng(5); ctx.fillStyle = '#fff';
  for (let i = 0; i < 9; i++) { ctx.globalAlpha = 0.5 + rg() * 0.5; ctx.fillRect(x - r + rg() * 2 * r, y - r + rg() * 2 * r, r / 6, r / 6); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = 5; ctx.strokeStyle = t.accent2; ctx.shadowColor = t.accent2; ctx.shadowBlur = 18; ctx.stroke();
  ctx.restore();
}

export function confetti(ctx: Ctx, x: number, y: number, spread: number, n: number, t: Palette, seed = 1) {
  const r = rng(seed); const cols = [t.accent, t.accent2, '#fff', t.text];
  ctx.save();
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.translate(x + (r() - 0.5) * spread, y + (r() - 0.5) * spread); ctx.rotate(r() * 6);
    ctx.fillStyle = cols[i % cols.length];
    if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, 6 + r() * 6, 0, 7); ctx.fill(); }
    else if (i % 3 === 1) ctx.fillRect(-4, -12, 8, 24 * (0.6 + r() * 0.6));
    else { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 8); ctx.lineTo(-10, 8); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

export function note(ctx: Ctx, x: number, y: number, size: number, color: string, glyph = '♪', rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${size}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 9; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(glyph, 0, 0);
  ctx.fillStyle = color; ctx.fillText(glyph, 0, 0);
  ctx.restore();
}

// ── per-theme composite clusters ───────────────────────────────────────────

/** A lush cluster anchored on a corner. sx/sy are -1 or 1 to mirror toward the canvas centre. */
export function cluster(ctx: Ctx, x: number, y: number, sx: number, sy: number, s: number, t: Palette, k = 0) {
  const p = (dx: number, dy: number) => [x + dx * sx * s, y + dy * sy * s] as const;
  if (t.motif === 'sunny') {
    let [a, b] = p(150, 40); leaf(ctx, a, b, 120 * s, sx > 0 ? -0.5 : Math.PI + 0.5 * -1, GREEN);
    [a, b] = p(40, 150); leaf(ctx, a, b, 120 * s, sy > 0 ? 1.1 : -1.1, GREEN2);
    [a, b] = p(95, 95); leaf(ctx, a, b, 130 * s, Math.atan2(sy, sx) + 0.3, GREEN);
    [a, b] = p(150, 70); flower(ctx, a, b, 52 * s, '#fff', t.accent2, k, 8);
    [a, b] = p(62, 150); flower(ctx, a, b, 46 * s, t.accent, '#ffd23f', k + 1, 8);
    [a, b] = p(72, 62); flower(ctx, a, b, 74 * s, '#fff', '#ffb100', k + 2, 10);
    [a, b] = p(205, 140); heart(ctx, a, b, 22 * s, t.accent, 0.3);
  } else if (t.motif === 'neon') {
    let [a, b] = p(95, 95); starburst(ctx, a, b, 96 * s, t.accent, 14, 0.2 + k);
    [a, b] = p(95, 95); note(ctx, a, b, 70 * s, '#fff', '♫');
    [a, b] = p(205, 60); starburst(ctx, a, b, 46 * s, t.accent2, 10, 0.5);
    [a, b] = p(60, 210); heart(ctx, a, b, 36 * s, t.accent2, -0.25);
    [a, b] = p(190, 170); bolt(ctx, a, b, 0.8 * s, t.accent2, 0.4);
    [a, b] = p(260, 120); confetti(ctx, a, b, 120 * s, 10, t, 11 + k);
  } else if (t.motif === 'mint') {
    let [a, b] = p(70, 130); balloon(ctx, a, b, 46 * s, t.accent, -0.15 * sx);
    [a, b] = p(150, 90); balloon(ctx, a, b, 42 * s, t.accent2, 0.15 * sx);
    [a, b] = p(110, 190); balloon(ctx, a, b, 36 * s, '#fff', 0.05);
    [a, b] = p(70, 62); bow(ctx, a, b, 0.7 * s, '#ffd23f', 0.3 * sx);
    [a, b] = p(230, 60); note(ctx, a, b, 60 * s, t.accent, '♬', 0.2);
    [a, b] = p(220, 170); confetti(ctx, a, b, 130 * s, 10, t, 21 + k);
  } else {
    let [a, b] = p(110, 170); discoBall(ctx, a, b, 74 * s, t);
    [a, b] = p(46, 70); heart(ctx, a, b, 30 * s, t.accent, -0.3, true);
    [a, b] = p(200, 60); heart(ctx, a, b, 24 * s, t.accent2, 0.3, true);
    [a, b] = p(220, 150); starburst(ctx, a, b, 28 * s, t.accent2, 8, 0.3);
    [a, b] = p(40, 230); starburst(ctx, a, b, 22 * s, t.accent, 8, 0);
    [a, b] = p(260, 220); confetti(ctx, a, b, 110 * s, 8, t, 31 + k);
  }
}

/** Small cluster for the corners of each photo. */
export function photoDecor(ctx: Ctx, x: number, y: number, w: number, h: number, t: Palette, i: number) {
  const f = i % 2 ? -1 : 1;
  if (t.motif === 'sunny') {
    flower(ctx, x - 6, y - 6, 54, '#fff', '#ffb100', i, 9);
    leaf(ctx, x + 36, y - 22, 54, -0.3, GREEN); leaf(ctx, x - 22, y + 38, 54, 1.9, GREEN2);
    flower(ctx, x + w + 4, y + h + 2, 44, t.accent, '#ffd23f', i + 2, 8);
    leaf(ctx, x + w - 40, y + h + 14, 48, Math.PI + 0.3, GREEN);
  } else if (t.motif === 'neon') {
    starburst(ctx, x + (f > 0 ? w : 0), y - 8, 40, t.accent2, 10, i);
    heart(ctx, x + (f > 0 ? 0 : w), y + h + 6, 28, t.accent, f * 0.3);
    bolt(ctx, x + (f > 0 ? 6 : w - 6), y + 40, 0.5, t.accent2, 0.3);
  } else if (t.motif === 'mint') {
    bow(ctx, x + (f > 0 ? 6 : w - 6), y - 6, 0.55, t.accent2, -0.3 * f);
    note(ctx, x + (f > 0 ? w : 0), y + h + 4, 50, t.accent, i % 2 ? '♪' : '♫', 0.25);
    balloon(ctx, x + (f > 0 ? w + 8 : -8), y + 28, 24, i % 2 ? '#fff' : t.accent2);
  } else {
    heart(ctx, x + (f > 0 ? w : 0), y - 4, 28, t.accent, 0.2 * f, true);
    starburst(ctx, x + (f > 0 ? 0 : w), y + h + 4, 22, t.accent2, 8, 0.3);
    ctx.save(); ctx.shadowColor = t.accent2; ctx.shadowBlur = 16; ctx.fillStyle = t.accent2;
    ctx.beginPath(); ctx.arc(x + (f > 0 ? 0 : w), y - 4, 7, 0, 7); ctx.fill(); ctx.restore();
  }
}

/** Blooming ring of petals / bubbles / bulbs / zigzag around a rectangle (drawn behind the photo panel). */
export function bloomBorder(ctx: Ctx, x: number, y: number, w: number, h: number, t: Palette, pad = 36) {
  const L = x - pad, T = y - pad, R = x + w + pad, B = y + h + pad;
  const path: [number, number][] = [];
  const step = t.motif === 'sunny' ? 40 : t.motif === 'neon' ? 46 : t.motif === 'mint' ? 34 : 38;
  const walk = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) path.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
  };
  walk(L, T, R, T); walk(R, T, R, B); walk(R, B, L, B); walk(L, B, L, T);
  ctx.save();
  path.forEach(([px, py], i) => {
    if (t.motif === 'sunny') {
      ctx.beginPath(); ctx.arc(px, py, 22, 0, 7); ctx.fillStyle = i % 2 ? t.accent : '#fff'; ctx.fill(); outline(ctx, 4);
    } else if (t.motif === 'neon') {
      const cx = (L + R) / 2, cy = (T + B) / 2; const a = Math.atan2(py - cy, px - cx);
      ctx.save(); ctx.translate(px, py); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-16, -17); ctx.lineTo(26, 0); ctx.lineTo(-16, 17); ctx.closePath();
      ctx.fillStyle = i % 2 ? t.accent : t.accent2; ctx.fill(); outline(ctx, 4); ctx.restore();
    } else if (t.motif === 'mint') {
      ctx.beginPath(); ctx.arc(px, py, i % 2 ? 11 : 15, 0, 7); ctx.fillStyle = i % 2 ? '#fff' : t.accent2; ctx.fill(); outline(ctx, 3.5);
    } else {
      ctx.save(); ctx.shadowColor = i % 2 ? t.accent : t.accent2; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fillStyle = i % 2 ? t.accent : t.accent2; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    }
  });
  ctx.restore();
}

/** Banner decorations across the top edge: bunting, string lights, scallops… */
export function topGarnish(ctx: Ctx, W: number, t: Palette) {
  ctx.save();
  if (t.motif === 'mint') {
    const n = 12; const cols = [t.accent, '#ffd23f', t.accent2, '#fff'];
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.quadraticCurveTo(W / 2, 100, W, 28); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n; const px = u * W; const py = 28 + 2 * 36 * u * (1 - u) * 2 * 1.0;
      ctx.beginPath(); ctx.moveTo(px - 28, py - 2); ctx.lineTo(px + 28, py - 2); ctx.lineTo(px, py + 56); ctx.closePath();
      ctx.fillStyle = cols[i % 4]; ctx.fill(); outline(ctx, 4);
    }
  } else if (t.motif === 'night') {
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.quadraticCurveTo(W / 2, 110, W, 20); ctx.strokeStyle = 'rgba(255,244,226,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    const n = 14;
    for (let i = 1; i < n; i++) {
      const u = i / n; const px = u * W; const py = 20 + 2 * 45 * u * (1 - u) * 2;
      const c = i % 2 ? t.accent : t.accent2;
      ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 26; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py + 12, 11, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 3, py + 8, 3, 0, 7); ctx.fill();
    }
  } else if (t.motif === 'sunny') {
    for (let i = 0; i <= W / 54; i++) { ctx.beginPath(); ctx.arc(i * 54, 6, 30, 0, Math.PI); ctx.fillStyle = i % 2 ? '#fff' : t.accent; ctx.fill(); outline(ctx, 4); }
  } else {
    for (let i = 0; i < W / 44; i++) { ctx.beginPath(); ctx.moveTo(i * 44, 0); ctx.lineTo(i * 44 + 22, 34); ctx.lineTo(i * 44 + 44, 0); ctx.closePath(); ctx.fillStyle = i % 2 ? t.accent : t.accent2; ctx.fill(); outline(ctx, 4); }
  }
  ctx.restore();
}

/** Corner clusters, side stickers and top garnish for the whole picture. */
export function pageDecor(ctx: Ctx, W: number, H: number, t: Palette, headBottom: number) {
  topGarnish(ctx, W, t);
  // Narrow frames (strip, film) get smaller corner bunches so they frame the words instead of covering them.
  const top = W <= 900 ? 0.6 : 0.76;
  const bottom = W <= 900 ? 0.68 : 0.82;
  cluster(ctx, 6, 6, 1, 1, top, t, 0);
  cluster(ctx, W - 6, 6, -1, 1, top, t, 1);
  cluster(ctx, 6, H - 6, 1, -1, bottom, t, 2);
  cluster(ctx, W - 6, H - 6, -1, -1, bottom, t, 3);
  // side stickers
  const r = rng(77);
  for (let y = headBottom + 330, i = 0; y < H - 380; y += 420, i++) {
    const sx = i % 2 ? 1 : -1;
    const x = sx > 0 ? W - 14 : 14;
    if (t.motif === 'sunny') flower(ctx, x, y, 38, i % 2 ? t.accent : '#fff', '#ffb100', r() * 3, 8);
    else if (t.motif === 'neon') starburst(ctx, x, y, 34, i % 2 ? t.accent2 : t.accent, 10, r());
    else if (t.motif === 'mint') note(ctx, x, y, 56, i % 2 ? t.accent : t.accent2, i % 2 ? '♬' : '♪', r() - 0.5);
    else heart(ctx, x, y, 24, i % 2 ? t.accent : t.accent2, r() - 0.5, true);
  }
}
