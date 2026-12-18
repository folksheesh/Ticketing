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
   * the site then says the date is shared in the invitation, and the countdown stays hidden.
   */
  date: null as string | null,
  startTime: '12.00',
  endTime: '18.00',
  timezone: 'WIB',
  /** Invitation-only: how many seats there are. */
  capacity: 40,
  venue: {
    name: 'Inul Vizta Thamrin',
    building: 'Sarinah',
    address: 'Sarinah, Jl. M.H. Thamrin No.11, Menteng, Jakarta Pusat',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Inul+Vizta+Sarinah+Thamrin+Jakarta',
  },
} as const;

export const EVENT_TIME = `${EVENT.startTime}–${EVENT.endTime} ${EVENT.timezone}`;

/** "Sabtu, 14 Februari 2027", or a fallback line when the date is not set yet. */
export function formatEventDate(): string {
  if (!EVENT.date) return 'Tanggal diinfokan di undangan';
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
