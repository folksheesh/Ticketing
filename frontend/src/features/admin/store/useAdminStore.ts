import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Guest } from '../../../types/guest';
import { decodeTicket } from '../../../lib/ticket';
import { friendlyError, fromRow, isOnline, supabase, type GuestRow } from '../../../lib/supabase';

/** What a scan found, before the admin confirms anything. */
export type ScanOutcome =
  | { status: 'ready'; guest: Guest; isNew: boolean }
  | { status: 'already'; guest: Guest }
  | { status: 'error'; message: string };

export type SyncState = 'local' | 'loading' | 'live' | 'offline';

interface AdminState {
  /** Mirror of the guest list. Online: the Supabase table, kept live. Local: this browser's records. */
  guests: Guest[];
  sync: SyncState;
  /** Last failed write, shown in a banner until dismissed. */
  error: string | null;

  /** Online only: load the list and follow changes. Returns a stop function. */
  connect: () => () => void;
  clearError: () => void;

  /** Local mode: a guest registered on this device. */
  upsertGuest: (guest: Guest) => void;
  /** Reads a QR payload or ticket ID. Changes nothing: the admin confirms afterwards. */
  lookup: (raw: string) => Promise<ScanOutcome>;
  /** Readies a known guest for confirmation (manual search). */
  lookupGuest: (id: string) => ScanOutcome;
  /** Marks the guest present. 'already' when another door got there first. */
  confirmAttendance: (guest: Guest) => Promise<ScanOutcome>;
  checkIn: (id: string) => Promise<void>;
  undoCheckIn: (id: string) => Promise<void>;
  removeGuest: (id: string) => Promise<void>;
  /** Deletes every registration (and check-in). Cannot be undone. */
  resetAll: () => Promise<void>;
}

const COLUMNS = 'id, full_name, phone, email, registered_at, checked_in_at';
const byNewest = (a: Guest, b: Guest) => b.registeredAt.localeCompare(a.registeredAt);

let channel: RealtimeChannel | null = null;

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => {
      /** Overwrites one guest in the mirror (or adds it). */
      const put = (guest: Guest) =>
        set((s) => ({ guests: [guest, ...s.guests.filter((g) => g.id !== guest.id)].sort(byNewest) }));
      const drop = (id: string) => set((s) => ({ guests: s.guests.filter((g) => g.id !== id) }));
      const fail = (err: unknown): never => {
        const message = friendlyError(err);
        set({ error: message });
        throw new Error(message);
      };

      return {
        guests: [],
        sync: isOnline ? 'loading' : 'local',
        error: null,

        connect: () => {
          if (!supabase) return () => {};
          const db = supabase;
          let stopped = false;

          const load = async () => {
            const { data, error } = await db.from('guests').select(COLUMNS).order('registered_at', { ascending: false });
            if (stopped) return;
            if (error) { set({ sync: 'offline', error: friendlyError(error) }); return; }
            set({ guests: (data as GuestRow[]).map(fromRow), sync: 'live', error: null });
          };

          set({ sync: 'loading' });
          channel?.unsubscribe();
          channel = db
            .channel('guests-live')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'guests' }, (payload) => {
              if (payload.eventType === 'DELETE') drop((payload.old as { id: string }).id);
              else put(fromRow(payload.new as GuestRow));
            })
            .subscribe((status) => {
              if (stopped) return;
              // Reload after every (re)connect so nothing missed while offline is lost.
              if (status === 'SUBSCRIBED') void load();
              if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') set({ sync: 'offline' });
            });

          const onOnline = () => void load();
          // Safety net: realtime can drop without telling us, so re-read the list
          // every few seconds and whenever the admin comes back to this tab.
          const onVisible = () => { if (document.visibilityState === 'visible') void load(); };
          const timer = setInterval(() => void load(), 10_000);
          window.addEventListener('online', onOnline);
          document.addEventListener('visibilitychange', onVisible);
          return () => {
            stopped = true;
            clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('online', onOnline);
            channel?.unsubscribe();
            channel = null;
          };
        },

        clearError: () => set({ error: null }),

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

        lookup: async (raw) => {
          const decoded = decodeTicket(raw);
          if (decoded.kind === 'invalid') return { status: 'error', message: decoded.reason };
          const id = decoded.kind === 'guest' ? decoded.guest.id : decoded.id;

          if (supabase) {
            // Ask the database, not the mirror: another door may have just checked them in.
            const { data, error } = await supabase.from('guests').select(COLUMNS).eq('id', id).maybeSingle();
            if (error) return { status: 'error', message: friendlyError(error) };
            if (!data) return { status: 'error', message: `Tiket ${id} tidak ada di daftar tamu.` };
            const guest = fromRow(data as GuestRow);
            put(guest);
            return guest.checkedInAt ? { status: 'already', guest } : { status: 'ready', guest, isNew: false };
          }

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

        confirmAttendance: async (guest) => {
          if (supabase) {
            // Only sets the time if nobody has yet, so two doors can't both admit the same ticket.
            const { data, error } = await supabase
              .from('guests')
              .update({ checked_in_at: new Date().toISOString() })
              .eq('id', guest.id)
              .is('checked_in_at', null)
              .select(COLUMNS);
            if (error) return { status: 'error', message: friendlyError(error) };
            if (data && data.length > 0) {
              const saved = fromRow(data[0] as GuestRow);
              put(saved);
              return { status: 'ready', guest: saved, isNew: false };
            }
            const again = await get().lookup(guest.id);
            return again.status === 'ready' ? { status: 'error', message: 'Gagal menyimpan. Coba lagi.' } : again;
          }

          const at = new Date().toISOString();
          get().upsertGuest({ ...guest, checkedInAt: at });
          return { status: 'ready', guest: get().guests.find((g) => g.id === guest.id) ?? { ...guest, checkedInAt: at }, isNew: false };
        },

        checkIn: async (id) => {
          if (supabase) {
            const { data, error } = await supabase
              .from('guests').update({ checked_in_at: new Date().toISOString() })
              .eq('id', id).is('checked_in_at', null).select(COLUMNS);
            if (error) fail(error);
            if (data?.[0]) put(fromRow(data[0] as GuestRow));
            return;
          }
          set((s) => ({ guests: s.guests.map((g) => (g.id === id ? { ...g, checkedInAt: new Date().toISOString() } : g)) }));
        },

        undoCheckIn: async (id) => {
          if (supabase) {
            const { data, error } = await supabase
              .from('guests').update({ checked_in_at: null })
              .eq('id', id).select(COLUMNS);
            if (error) fail(error);
            if (data?.[0]) put(fromRow(data[0] as GuestRow));
            return;
          }
          set((s) => ({ guests: s.guests.map((g) => (g.id === id ? { ...g, checkedInAt: undefined } : g)) }));
        },

        removeGuest: async (id) => {
          if (supabase) {
            const { error } = await supabase.from('guests').delete().eq('id', id);
            if (error) fail(error);
          }
          drop(id);
        },

        resetAll: async () => {
          if (supabase) {
            const { error } = await supabase.from('guests').delete().neq('id', '');
            if (error) fail(error);
          }
          set({ guests: [] });
        },
      };
    },
    // Online, this is only a cache so the screen isn't empty while reconnecting.
    // Bumped name: drops any old cached list in this browser so it reloads from the database.
    { name: 'neo20-admin-v2', partialize: (s) => ({ guests: s.guests }) },
  ),
);
