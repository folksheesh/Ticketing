import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Guest } from '../../../types/guest';
import { decodeTicket } from '../../../lib/ticket';

export type ScanOutcome =
  | { status: 'admitted'; guest: Guest; isNew: boolean }
  | { status: 'already'; guest: Guest }
  | { status: 'error'; message: string };

interface AdminState {
  guests: Guest[];
  lastScan: (ScanOutcome & { at: string }) | null;

  /** Adds a guest, or refreshes their details if the ID is already known. */
  upsertGuest: (guest: Guest) => void;
  /** Reads a QR payload or ticket ID and checks the guest in. */
  scan: (raw: string) => ScanOutcome;
  checkIn: (id: string) => void;
  undoCheckIn: (id: string) => void;
  removeGuest: (id: string) => void;
  clearScan: () => void;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      guests: [],
      lastScan: null,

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

      scan: (raw) => {
        const decoded = decodeTicket(raw);
        let outcome: ScanOutcome;

        if (decoded.kind === 'invalid') {
          outcome = { status: 'error', message: decoded.reason };
        } else {
          const id = decoded.kind === 'guest' ? decoded.guest.id : decoded.id;
          const known = get().guests.find((g) => g.id === id);

          if (known?.checkedInAt) {
            outcome = { status: 'already', guest: known };
          } else if (known || decoded.kind === 'guest') {
            const base = known ?? (decoded as { guest: Guest }).guest;
            const admitted: Guest = { ...base, checkedInAt: new Date().toISOString() };
            get().upsertGuest(admitted);
            outcome = { status: 'admitted', guest: admitted, isNew: !known };
          } else {
            outcome = {
              status: 'error',
              message: `Tiket ${id} belum tercatat di perangkat ini. Minta tamu menunjukkan QR-nya, bukan hanya ID.`,
            };
          }
        }

        set({ lastScan: { ...outcome, at: new Date().toISOString() } });
        return outcome;
      },

      checkIn: (id) =>
        set((state) => ({
          guests: state.guests.map((g) => (g.id === id ? { ...g, checkedInAt: new Date().toISOString() } : g)),
        })),

      undoCheckIn: (id) =>
        set((state) => ({
          guests: state.guests.map((g) => (g.id === id ? { ...g, checkedInAt: undefined } : g)),
          lastScan: state.lastScan && 'guest' in state.lastScan && state.lastScan.guest.id === id ? null : state.lastScan,
        })),

      removeGuest: (id) => set((state) => ({ guests: state.guests.filter((g) => g.id !== id) })),

      clearScan: () => set({ lastScan: null }),
    }),
    { name: 'neo20-admin', partialize: (s) => ({ guests: s.guests }) },
  ),
);
