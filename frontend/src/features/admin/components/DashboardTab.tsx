import type { ElementType } from 'react';
import { Link } from 'react-router';
import { UserCheck, Users, Clock, ScanQrCode, Info } from 'lucide-react';
import { useAdminStore } from '../store/useAdminStore';
import { EVENT, EVENT_TIME } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { isOnline } from '../../../lib/supabase';

function Stat({ label, value, sub, icon: Icon, tone }: { label: string; value: number | string; sub?: string; icon: ElementType; tone: string }) {
  return (
    <div className="rounded-3xl border-2 border-ink bg-white p-5 shadow-hard-sm">
      <div className={`mb-4 inline-grid h-11 w-11 place-items-center rounded-xl border-2 border-ink ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-ink/60">{label}</p>
      <p className="font-display text-5xl leading-none">{value}</p>
      {sub && <p className="mt-2 text-xs font-medium text-ink/50">{sub}</p>}
    </div>
  );
}

export function DashboardTab() {
  const guests = useAdminStore((s) => s.guests);
  const total = guests.length;
  const inside = guests.filter((g) => g.checkedInAt).length;
  const pct = total ? Math.round((inside / total) * 100) : 0;

  const recent = [...guests]
    .map((g) => ({ g, at: g.checkedInAt ?? g.registeredAt, kind: g.checkedInAt ? 'hadir' : 'daftar' }))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none">Dashboard</h1>
          <p className="mt-2 text-sm text-ink/60">{EVENT.name} · {EVENT_TIME} · {EVENT.venue.name}</p>
        </div>
        <Link to={ROUTES.ADMIN_SCANNER} className="pill pill--pink">
          <ScanQrCode className="h-5 w-5" /> Buka scanner
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border-2 border-ink bg-violet p-7 text-paper shadow-hard lg:row-span-1">
          <p className="text-sm font-bold uppercase tracking-widest text-paper/70">Kehadiran</p>
          <p className="mt-2 font-display text-7xl leading-none">
            {inside}<span className="text-3xl text-paper/60"> / {total}</span>
          </p>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-sun transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-paper/70">{total ? `${pct}% tamu terdaftar sudah hadir` : 'Belum ada tamu terdaftar'}</p>
        </div>
        <Stat label="Terdaftar" value={total} sub="Di perangkat ini" icon={Users} tone="bg-pink" />
        <Stat label="Sudah hadir" value={inside} sub="Dikonfirmasi lewat scanner" icon={UserCheck} tone="bg-mint" />
        <Stat label="Belum datang" value={total - inside} sub="Terdaftar, belum di-scan" icon={Clock} tone="bg-sun" />
      </div>

      <div className="flex gap-3 rounded-2xl border-2 border-dashed border-ink/40 bg-white/60 p-4 text-sm text-ink/75">
        <Info className="mt-0.5 h-5 w-5 flex-none" />
        {isOnline ? (
          <p>
            Data tersimpan online dan langsung terbagi ke semua admin yang sedang masuk. Kalau satu pintu men-scan
            atau check-in seseorang, layar admin lain ikut berubah dan QR yang sama akan ditolak sebagai <b>sudah dipakai</b>.
          </p>
        ) : (
          <p>
            Mode lokal: data hanya dari <b>perangkat ini</b>. Pakai satu HP yang sama untuk scan sepanjang acara.
          </p>
        )}
      </div>

      <section className="overflow-hidden rounded-3xl border-2 border-ink bg-white">
        <div className="flex items-center justify-between border-b-2 border-ink px-6 py-4">
          <h2 className="font-display text-2xl">Aktivitas terakhir</h2>
          <Link to={ROUTES.ADMIN_GUESTS} className="text-sm font-semibold underline underline-offset-4">Semua tamu</Link>
        </div>
        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-ink/60">
            <Users className="h-8 w-8" />
            <p className="font-semibold text-ink">Belum ada tamu</p>
            <p className="text-sm">Tamu muncul di sini setelah daftar di perangkat ini atau setelah QR-nya di-scan.</p>
          </div>
        ) : (
          <ul className="divide-y divide-ink/10">
            {recent.map(({ g, at, kind }) => (
              <li key={g.id} className="flex items-center gap-4 px-6 py-3">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-ink bg-pink font-display text-sm">
                  {g.fullName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{g.fullName}</p>
                  <p className="font-mono text-xs text-ink/50">{g.id}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${kind === 'hadir' ? 'bg-mint' : 'bg-sun'}`}>{kind}</span>
                <time className="w-24 text-right text-xs text-ink/60" dateTime={at}>
                  {new Date(at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
