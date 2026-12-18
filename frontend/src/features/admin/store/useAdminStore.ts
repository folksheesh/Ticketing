import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Guest } from '../../../types/guest';
import { decodeTicket } from '../../../lib/ticket';

/** What a scan found, before the admin confirms anything. */
export type ScanOutcome =
  | { status: 'ready'; guest: Guest; isNew: boolean }
  | { status: 'already'; guest: Guest }
  | { status: 'error'; message: string };

interface AdminState {
  guests: Guest[];

  /** Adds a guest, or refreshes their details if the ID is already known. Keeps an existing check-in. */
  upsertGuest: (guest: Guest) => void;
  /** Reads a QR payload or ticket ID. Changes nothing: the admin confirms afterwards. */
  lookup: (raw: string) => ScanOutcome;
  /** Readies a known guest for confirmation (manual search). */
  lookupGuest: (id: string) => ScanOutcome;
  /** Records the guest as present now and returns the stored record. */
  confirmAttendance: (guest: Guest) => Guest;
  checkIn: (id: string) => void;
  undoCheckIn: (id: string) => void;
  removeGuest: (id: string) => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      guests: [],

      upsertGuest: (guest) =>
        set((state) => {
          const existing = state.guests.find((g) => g.id === guest.id);
          if (!existing) return { guests: [guest, ...state.guests] };
          return {
            guests: state.guests.map((g) =>
              g.id === guest.id ? { ...g, ...guest, checkedInAt: g.checkedInAt ?? guest.checkedInAt } : g,
            ),
          };
        }),

      lookup: (raw) => {
        const decoded = decodeTicket(raw);
        if (decoded.kind === 'invalid') return { status: 'error', message: decoded.reason };

        const id = decoded.kind === 'guest' ? decoded.guest.id : decoded.id;
        const known = get().guests.find((g) => g.id === id);
        if (known?.checkedInAt) return { status: 'already', guest: known };
        if (known) return { status: 'ready', guest: known, isNew: false };
        if (decoded.kind === 'guest') return { status: 'ready', guest: decoded.guest, isNew: true };
        return {
          status: 'error',
          message: `Tiket ${id} belum tercatat di perangkat ini. Minta tamu menunjukkan QR-nya, bukan hanya ID.`,
        };
      },

      lookupGuest: (id) => {
        const known = get().guests.find((g) => g.id === id);
        if (!known) return { status: 'error', message: 'Tamu tidak ditemukan.' };
        if (known.checkedInAt) return { status: 'already', guest: known };
        return { status: 'ready', guest: known, isNew: false };
      },

      confirmAttendance: (guest) => {
        const at = new Date().toISOString();
        get().upsertGuest({ ...guest, checkedInAt: at });
        return get().guests.find((g) => g.id === guest.id) ?? { ...guest, checkedInAt: at };
      },

      checkIn: (id) =>
        set((state) => ({
          guests: state.guests.map((g) => (g.id === id ? { ...g, checkedInAt: new Date().toISOString() } : g)),
        })),

      undoCheckIn: (id) =>
        set((state) => ({
          guests: state.guests.map((g) => (g.id === id ? { ...g, checkedInAt: undefined } : g)),
        })),

      removeGuest: (id) => set((state) => ({ guests: state.guests.filter((g) => g.id !== id) })),
    }),
    { name: 'neo20-admin', partialize: (s) => ({ guests: s.guests }) },
  ),
);
