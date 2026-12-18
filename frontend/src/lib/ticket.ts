import QRCode from 'qrcode';
import { EVENT, EVENT_TIME, formatEventDate } from '../constants/event';
import type { Guest } from '../types/guest';

const LOGO_SRC = '/neo20-logo.png';

/*
 * The site has no server, so a ticket carries its own guest data inside the QR code.
 * The door scanner can then admit someone who registered on their own phone:
 * it reads the name and ID straight from the code.
 *
 * Format: NEO20.<base64url(json)>.<checksum>
 * The checksum only catches typos and casual edits: anyone who reads this file can forge it.
 * That is fine for a 40-person private karaoke, not for anything that costs money.
 */

const PREFIX = 'NEO20';
const SALT = 'neo20-karaoke-sarinah';
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I

export function generateTicketId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return 'NEO-' + Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
}

function checksum(text: string): string {
  // FNV-1a, 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).toUpperCase();
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

interface Payload { i: string; n: string; p: string; e?: string; t: number }

export function encodeTicket(guest: Guest): string {
  const payload: Payload = {
    i: guest.id,
    n: guest.fullName,
    p: guest.phone,
    t: Math.floor(new Date(guest.registeredAt).getTime() / 1000),
  };
  if (guest.email) payload.e = guest.email;
  const body = toBase64Url(JSON.stringify(payload));
  return `${PREFIX}.${body}.${checksum(SALT + body)}`;
}

export type DecodeResult =
  | { kind: 'guest'; guest: Guest }
  | { kind: 'id'; id: string }
  | { kind: 'invalid'; reason: string };

/** Reads what a scanner or the manual field gave: a full QR payload or a bare ticket ID. */
export function decodeTicket(raw: string): DecodeResult {
  const text = raw.trim();

  const bareId = text.toUpperCase().replace(/\s+/g, '');
  if (/^NEO-?[A-Z0-9]{5}$/.test(bareId)) {
    return { kind: 'id', id: bareId.includes('-') ? bareId : `NEO-${bareId.slice(3)}` };
  }

  const parts = text.split('.');
  if (parts.length !== 3 || parts[0] !== PREFIX) {
    return { kind: 'invalid', reason: 'QR ini bukan tiket NEO20.' };
  }
  const [, body, sum] = parts;
  if (checksum(SALT + body) !== sum) {
    return { kind: 'invalid', reason: 'QR rusak atau sudah diubah.' };
  }
  try {
    const p = JSON.parse(fromBase64Url(body)) as Payload;
    if (!p.i || !p.n) throw new Error('missing fields');
    return {
      kind: 'guest',
      guest: {
        id: p.i,
        fullName: p.n,
        phone: p.p ?? '',
        email: p.e,
        registeredAt: new Date(p.t * 1000).toISOString(),
      },
    };
  } catch {
    return { kind: 'invalid', reason: 'Isi QR tidak bisa dibaca.' };
  }
}

export function ticketQrDataUrl(guest: Guest, width = 520): Promise<string> {
  return QRCode.toDataURL(encodeTicket(guest), {
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#170f2e', light: '#ffffff' },
  });
}

/** 0812… → 62812…, for wa.me links. */
export function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

// ── Ticket image ──────────────────────────────────────────────────────────────
// Drawn on a canvas by hand rather than screenshotted from the DOM, so the PNG
// looks the same on every phone and needs no screenshot library.

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, start: number, maxWidth: number) {
  let size = start;
  ctx.font = font(size);
  while (size > 20 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = font(size);
  }
  return size;
}

export async function renderTicketPng(guest: Guest): Promise<Blob> {
  const W = 1080;
  const H = 1720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  await Promise.all([
    document.fonts.load('120px Anton'),
    document.fonts.load('600 40px "Space Grotesk"'),
    document.fonts.load('italic 60px "Instrument Serif"'),
  ]).catch(() => undefined);

  const ink = '#170f2e';
  const paper = '#fff4e2';
  const pink = '#ff4f9a';
  const violet = '#5b2bf0';

  // Background
  ctx.fillStyle = violet;
  ctx.fillRect(0, 0, W, H);

  // Ticket body with a notch on each side
  const x = 70, y = 70, w = W - 140, h = H - 140, notchY = 1020, r = 48;
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 40);
  ctx.fill();
  ctx.fillStyle = violet;
  for (const cx of [x, x + w]) {
    ctx.beginPath();
    ctx.arc(cx, notchY, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Header band
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, 380, [40, 40, 0, 0]);
  ctx.clip();
  ctx.fillStyle = pink;
  ctx.fillRect(x, y, w, 380);
  // vinyl grooves decoration
  ctx.strokeStyle = 'rgba(23,15,46,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(x + w - 40, y + 330, 90 + i * 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 34px "Space Grotesk", sans-serif';
  ctx.fillText('E-TICKET · ADMIT ONE', x + 60, y + 90);
  ctx.font = '190px Anton, Impact, sans-serif';
  ctx.fillText(EVENT.short, x + 54, y + 290);
  ctx.font = 'italic 76px "Instrument Serif", serif';
  ctx.fillStyle = paper;
  ctx.fillText('karaoke day', x + 60, y + 350);

  // Guest name
  ctx.fillStyle = ink;
  ctx.font = '600 30px "Space Grotesk", sans-serif';
  ctx.fillText('NAMA TAMU', x + 60, y + 470);
  const nameFont = (s: number) => `${s}px Anton, Impact, sans-serif`;
  fitText(ctx, guest.fullName.toUpperCase(), nameFont, 110, w - 120);
  ctx.fillText(guest.fullName.toUpperCase(), x + 60, y + 580);

  // Details grid
  const details: [string, string][] = [
    ['WAKTU', EVENT_TIME],
    ['TANGGAL', formatEventDate()],
    ['TEMPAT', `${EVENT.venue.name}, ${EVENT.venue.building}`],
  ];
  let dy = y + 670;
  for (const [label, value] of details) {
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = 'rgba(23,15,46,0.55)';
    ctx.fillText(label, x + 60, dy);
    ctx.font = '600 40px "Space Grotesk", sans-serif';
    ctx.fillStyle = ink;
    fitText(ctx, value, (s) => `600 ${s}px "Space Grotesk", sans-serif`, 40, w - 120);
    ctx.fillText(value, x + 60, dy + 50);
    dy += 110;
  }

  // Perforation
  ctx.strokeStyle = 'rgba(23,15,46,0.35)';
  ctx.setLineDash([18, 16]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + r + 20, notchY);
  ctx.lineTo(x + w - r - 20, notchY);
  ctx.stroke();
  ctx.setLineDash([]);

  // QR
  const qr = await loadImage(await ticketQrDataUrl(guest, 560));
  const qrSize = 470;
  const qx = x + 60, qy = notchY + 70;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(qx - 20, qy - 20, qrSize + 40, qrSize + 40, 24);
  ctx.fill();
  ctx.drawImage(qr, qx, qy, qrSize, qrSize);

  // Ticket ID + hint
  const tx = qx + qrSize + 60;
  ctx.fillStyle = 'rgba(23,15,46,0.55)';
  ctx.font = '600 26px "Space Grotesk", sans-serif';
  ctx.fillText('TICKET ID', tx, qy + 30);
  ctx.fillStyle = ink;
  ctx.font = '64px Anton, Impact, sans-serif';
  ctx.fillText(guest.id, tx, qy + 110);
  ctx.font = 'italic 44px "Instrument Serif", serif';
  const hint = ['Tunjukkan QR ini', 'di pintu masuk.', 'Satu tiket,', 'satu orang.'];
  hint.forEach((line, i) => ctx.fillText(line, tx, qy + 220 + i * 54));

  // NEO20 logo on a cream disc, tilted like a sticker
  const logo = await loadImage(LOGO_SRC).catch(() => null);
  if (logo) {
    ctx.save();
    ctx.translate(x + w - 170, y + 190);
    ctx.rotate(0.14);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(10, 10, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paper;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(logo, -108, -108, 216, 216);
    ctx.restore();
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
