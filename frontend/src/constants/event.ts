/**
 * Everything the site says about the event lives here.
 * Change a value once and the landing page, the ticket and the PNG all follow.
 */
export const EVENT = {
  name: 'NEO20 Gathering',
  short: 'NEO20',
  title: 'Karaoke Day',
  /**
   * Event date as 'YYYY-MM-DD'. Leave `null` until it is confirmed:
   * the site then says the date is coming soon, and the countdown stays hidden.
   */
  date: '2026-12-22' as string | null,
  startTime: '12.00',
  endTime: '18.00',
  timezone: 'WIB',
  venue: {
    name: 'Inul Vista',
    building: 'Menara Cakrawala Lt.4 (Djakarta Theater)',
    /** Short form for chips, the photobooth footer and other tight spots. */
    area: 'Lt.4 Djakarta Theater',
    address: 'Menara Cakrawala Lt.4 (Djakarta Theater), Jl. M.H. Thamrin No.9, Jakarta Pusat',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Inul+Vista+Menara+Cakrawala+Djakarta+Theater+Jakarta',
  },
  /** The gift exchange every guest has to prepare for. */
  gift: {
    maxPrice: 'Rp50.000',
    wrap: 'kertas sampul coklat',
    short: 'Wajib bawa 1 kado, maksimal Rp50.000, dibungkus kertas sampul coklat',
  },
} as const;

/** Run of show, shown on the landing page. Times are 24h, WIB. */
export const ITINERARY: { from: string; to: string; title: string; note?: string; kind: 'start' | 'eat' | 'talk' | 'main' | 'sing' }[] = [
  { from: '12.00', to: '12.30', title: 'Registrasi', note: 'Tunjukkan QR tiketmu, jangan lupa bawa kadonya.', kind: 'start' },
  { from: '12.30', to: '13.00', title: 'Makan Siang', kind: 'eat' },
  { from: '13.00', to: '13.15', title: 'Opening', kind: 'talk' },
  { from: '13.15', to: '13.45', title: 'Ice Breaking', kind: 'talk' },
  { from: '13.45', to: '15.30', title: 'Acara Utama', note: 'Sharing Session, Tuker Kado, Energizing', kind: 'main' },
  { from: '15.30', to: '17.00', title: 'Bernyanyi Pestaria', kind: 'sing' },
];

export const EVENT_TIME = `${EVENT.startTime}–${EVENT.endTime} ${EVENT.timezone}`;

/** "Sabtu, 14 Februari 2027", or a fallback line when the date is not set yet. */
export function formatEventDate(): string {
  if (!EVENT.date) return 'Tanggal segera diumumkan';
  const d = new Date(`${EVENT.date}T00:00:00+07:00`);
  return d.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  });
}

/** The moment doors open, for the countdown. `null` when no date is set. */
export function eventStart(): Date | null {
  if (!EVENT.date) return null;
  return new Date(`${EVENT.date}T${EVENT.startTime.replace('.', ':')}:00+07:00`);
}

/** The moment the event ends. `null` when no date is set. */
export function eventEnd(): Date | null {
  if (!EVENT.date) return null;
  return new Date(`${EVENT.date}T${EVENT.endTime.replace('.', ':')}:00+07:00`);
}

/** "22" and "DES" for the big backdrop type. `null` when no date is set. */
export function eventDateParts(): { day: string; month: string } | null {
  if (!EVENT.date) return null;
  const d = new Date(`${EVENT.date}T00:00:00+07:00`);
  const opts = { timeZone: 'Asia/Jakarta' } as const;
  return {
    day: d.toLocaleDateString('id-ID', { ...opts, day: 'numeric' }),
    month: d.toLocaleDateString('id-ID', { ...opts, month: 'short' }).replace('.', '').toUpperCase(),
  };
}

/** Google Calendar "add event" link, or `null` when no date is set. */
export function calendarUrl(): string | null {
  const start = eventStart();
  const end = eventEnd();
  if (!start || !end) return null;
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${EVENT.name} · ${EVENT.title}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    location: `${EVENT.venue.name}, ${EVENT.venue.address}`,
    details: 'Karaoke bareng. Tunjukkan QR tiketmu di pintu masuk.',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
