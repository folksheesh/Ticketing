import { useState } from 'react';
import { Search, X, CheckCircle2, Clock, Download, MessageCircle, Trash2, Undo2, LogIn, TriangleAlert } from 'lucide-react';
import { useAdminStore } from '../store/useAdminStore';
import type { Guest } from '../../../types/guest';
import { toWhatsAppNumber } from '../../../lib/ticket';
import { EVENT } from '../../../constants/event';
import { cn } from '../../../lib/cn';

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';

function ResetDialog({ count, onClose }: { count: number; onClose: () => void }) {
  const resetAll = useAdminStore((s) => s.resetAll);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ok = word.trim().toUpperCase() === 'RESET';

  const run = async () => {
    setBusy(true);
    setErr('');
    try {
      await resetAll();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal reset.');
      setBusy(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-ink/50" onClick={busy ? undefined : onClose} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="reset-title" className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 space-y-4 rounded-3xl border-2 border-ink bg-paper p-6 shadow-hard">
        <TriangleAlert className="h-9 w-9 text-[#c2124f]" />
        <h2 id="reset-title" className="font-display text-3xl leading-none">Reset semua pendaftaran?</h2>
        <p className="text-sm font-medium text-ink/75">
          {count} pendaftaran beserta data check-in akan <b>dihapus permanen</b> dan tidak bisa dikembalikan. Tiket lama jadi tidak valid,
          dan tamu yang membuka halaman daftar akan diminta mendaftar ulang. Export CSV dulu kalau datanya masih dibutuhkan.
        </p>
        <label className="block space-y-1 text-sm font-bold">
          Ketik <code className="rounded bg-sun px-1.5">RESET</code> untuk melanjutkan
          <input
            className="w-full rounded-xl border-2 border-ink bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-4 focus:ring-sun"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoFocus
            autoComplete="off"
          />
        </label>
        {err && <p role="alert" className="text-sm font-semibold text-[#c2124f]">{err}</p>}
        <div className="flex gap-2">
          <button className="pill pill--paper flex-1 justify-center" onClick={onClose} disabled={busy}>Batal</button>
          <button className="pill pill--pink flex-1 justify-center" onClick={run} disabled={!ok || busy}>
            {busy ? 'Menghapus…' : 'Hapus semua'}
          </button>
        </div>
      </div>
    </>
  );
}

function exportCsv(guests: Guest[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ['Ticket ID', 'Nama', 'WhatsApp', 'Email', 'Terdaftar', 'Masuk'],
    ...guests.map((g) => [g.id, g.fullName, g.phone, g.email ?? '', g.registeredAt, g.checkedInAt ?? '']),
  ];
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `tamu-${EVENT.short.toLowerCase()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function GuestDrawer({ guestId, onClose }: { guestId: string; onClose: () => void }) {
  const guest = useAdminStore((s) => s.guests.find((g) => g.id === guestId));
  const { checkIn, undoCheckIn, removeGuest } = useAdminStore();
  if (!guest) return null;

  const rows: [string, string][] = [
    ['Ticket ID', guest.id],
    ['WhatsApp', guest.phone || '–'],
    ['Email', guest.email || '–'],
    ['Terdaftar', fmt(guest.registeredAt)],
    ['Masuk', fmt(guest.checkedInAt)],
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 bg-ink/40" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l-2 border-ink bg-paper" aria-label="Detail tamu">
        <div className="flex items-center justify-between border-b-2 border-ink px-6 py-4">
          <h2 className="font-display text-2xl">Detail tamu</h2>
          <button onClick={onClose} aria-label="Tutup"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-6 p-6">
          <div>
            <p className="font-display text-4xl leading-none">{guest.fullName}</p>
            <span className={cn('mt-3 inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-xs font-bold', guest.checkedInAt ? 'bg-mint' : 'bg-sun')}>
              {guest.checkedInAt ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {guest.checkedInAt ? 'Sudah masuk' : 'Belum datang'}
            </span>
          </div>
          <dl className="divide-y divide-ink/10 rounded-2xl border-2 border-ink bg-white">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <dt className="text-ink/60">{k}</dt>
                <dd className="text-right font-semibold break-all">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-3">
            {guest.checkedInAt ? (
              <button className="pill pill--paper justify-center" onClick={() => undoCheckIn(guest.id)}>
                <Undo2 className="h-4 w-4" /> Batalkan check-in
              </button>
            ) : (
              <button className="pill justify-center" onClick={() => checkIn(guest.id)}>
                <LogIn className="h-4 w-4" /> Check-in manual
              </button>
            )}
            {guest.phone && (
              <a className="pill pill--paper justify-center" href={`https://wa.me/${toWhatsAppNumber(guest.phone)}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> Chat WhatsApp
              </a>
            )}
            <button
              className="inline-flex items-center justify-center gap-2 py-2 text-sm font-semibold text-[#c2124f] underline underline-offset-4"
              onClick={() => {
                if (confirm(`Hapus ${guest.fullName} dari daftar di perangkat ini?`)) { removeGuest(guest.id); onClose(); }
              }}
            >
              <Trash2 className="h-4 w-4" /> Hapus dari daftar
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export function GuestListTab() {
  const guests = useAdminStore((s) => s.guests);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = guests.filter((g) => {
    const match = !q || g.fullName.toLowerCase().includes(q) || g.id.toLowerCase().includes(q) || g.phone.includes(q);
    const state = filter === 'all' || (filter === 'in' ? !!g.checkedInAt : !g.checkedInAt);
    return match && state;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none">Daftar tamu</h1>
          <p className="mt-2 text-sm text-ink/60">{guests.length} tamu terdaftar · {guests.filter((g) => g.checkedInAt).length} sudah hadir.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="pill pill--paper" onClick={() => exportCsv(guests)} disabled={guests.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button className="pill pill--paper !text-[#c2124f]" onClick={() => setResetOpen(true)}>
            <Trash2 className="h-4 w-4" /> Reset semua
          </button>
        </div>
      </div>
      {resetOpen && <ResetDialog count={guests.length} onClose={() => setResetOpen(false)} />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Cari tamu</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" />
          <input
            className="w-full rounded-full border-2 border-ink bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:shadow-hard-sm"
            placeholder="Cari nama, ID, nomor…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="flex rounded-full border-2 border-ink bg-white p-1" role="group" aria-label="Filter">
          {([['all', 'Semua'], ['in', 'Sudah masuk'], ['out', 'Belum datang']] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={cn('flex-1 rounded-full px-4 py-1.5 text-xs font-bold transition-colors', filter === k ? 'bg-ink text-paper' : 'hover:bg-ink/5')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border-2 border-ink bg-white">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-semibold">{guests.length === 0 ? 'Belum ada tamu' : 'Tidak ada yang cocok'}</p>
            <p className="mt-1 text-sm text-ink/60">
              {guests.length === 0 ? 'Tamu tercatat setelah daftar di perangkat ini atau setelah QR-nya di-scan.' : 'Coba kata kunci atau filter lain.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <thead>
                <tr className="border-b-2 border-ink text-xs font-bold uppercase tracking-wider text-ink/60">
                  <th className="px-5 py-3">Nama</th>
                  <th className="px-5 py-3">WhatsApp</th>
                  <th className="px-5 py-3">Terdaftar</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {filtered.map((g) => (
                  <tr key={g.id} onClick={() => setSelected(g.id)} className="cursor-pointer transition-colors hover:bg-sun/20">
                    <td className="px-5 py-3">
                      <button className="text-left" onClick={() => setSelected(g.id)}>
                        <span className="block font-semibold">{g.fullName}</span>
                        <span className="block font-mono text-xs text-ink/50">{g.id}</span>
                      </button>
                    </td>
                    <td className="px-5 py-3 text-sm">{g.phone || '–'}</td>
                    <td className="px-5 py-3 text-sm text-ink/70">{fmt(g.registeredAt)}</td>
                    <td className="px-5 py-3">
                      <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold', g.checkedInAt ? 'bg-mint' : 'bg-sun')}>
                        {g.checkedInAt ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                        {g.checkedInAt ? `Masuk ${fmt(g.checkedInAt).split(' ').pop()}` : 'Belum'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && <GuestDrawer guestId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
