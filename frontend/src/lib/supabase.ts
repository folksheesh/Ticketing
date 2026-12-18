import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Guest } from '../types/guest';

/*
 * Supabase is the shared guest list. Set both variables (see .env.example)
 * to turn it on. Without them the app falls back to keeping data in each
 * browser, which is handy for local development.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const isOnline = supabase !== null;

/** A row of public.guests as Postgres returns it. */
export interface GuestRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  registered_at: string;
  checked_in_at?: string | null;
}

export function fromRow(r: GuestRow): Guest {
  return {
    id: r.id,
    fullName: r.full_name ?? '',
    phone: r.phone ?? '',
    email: r.email ?? undefined,
    registeredAt: r.registered_at,
    checkedInAt: r.checked_in_at ?? undefined,
  };
}

/** Turns a Supabase/network error into a sentence for the door team. */
export function friendlyError(err: unknown): string {
  const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : String(err);
  if (/fetch|network|Failed to/i.test(msg)) return 'Tidak ada koneksi internet. Cek sinyal lalu coba lagi.';
  if (/JWT|session|auth/i.test(msg)) return 'Sesi login habis. Muat ulang halaman lalu masuk lagi.';
  if (/permission|policy|42501/i.test(msg)) return 'Akun ini tidak punya akses admin.';
  return 'Terjadi kesalahan: ' + msg;
}
