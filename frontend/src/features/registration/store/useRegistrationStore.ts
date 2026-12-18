import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Guest } from '../../../types/guest';

interface RegistrationState {
  /** The ticket issued on this device, kept so a guest can reopen it later. */
  ticket: Guest | null;
  setTicket: (ticket: Guest) => void;
  reset: () => void;
}

export const useRegistrationStore = create<RegistrationState>()(
  persist(
    (set) => ({
      ticket: null,
      setTicket: (ticket) => set({ ticket }),
      reset: () => set({ ticket: null }),
    }),
    { name: 'neo20-my-ticket' },
  ),
);
