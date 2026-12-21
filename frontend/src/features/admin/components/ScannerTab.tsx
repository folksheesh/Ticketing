import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import { AnimatePresence, motion } from 'framer-motion';
import { ScanQrCode, XCircle, AlertTriangle, Search, Check, SwitchCamera } from 'lucide-react';
import { useAdminStore, type ScanOutcome } from '../store/useAdminStore';
import { playError, playFound, playWelcome } from '../../../lib/sound';
import { WelcomeStage, WELCOME_MS, NOTICE_MS, type StageState } from './WelcomeStage';
import '../../../styles/scanner.css';

const READER_ID = 'qr-reader';
const MARQ = 'NEO20 ✦ KARAOKE DAY ✦ CHECK-IN ✦ NYANYI SEOLAH DI KAMAR MANDI ✦ ';

function toStage(outcome: ScanOutcome): StageState {
  if (outcome.status === 'ready') return { phase: 'ready', guest: outcome.guest, isNew: outcome.isNew };
  if (outcome.status === 'already') return { phase: 'already', guest: outcome.guest };
  return { phase: 'error', message: outcome.message };
}

function timeOf(iso?: string) {
  return iso ? new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
}

/** 9x9 decorative QR: three finder squares plus scattered data modules. */
const QR_CELLS: boolean[] = (() => {
  const g: boolean[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const block = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      if (block) g.push(!(r % 3 === 1 && c % 3 === 1));
      else g.push((r * 7 + c * 13 + r * c) % 5 < 2);
    }
  }
  return g;
})();


export function ScannerTab() {
  const guests = useAdminStore((s) => s.guests);
  const { lookup, lookupGuest, confirmAttendance, undoCheckIn } = useAdminStore.getState();

  const [running, setRunning] = useState(false);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [switching, setSwitching] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState<StageState | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const stageOpen = useRef(false);
  const lastRef = useRef({ text: '', at: 0 });
  const autoClose = useRef<ReturnType<typeof setTimeout>>(undefined);

  const pauseCamera = () => {
    const s = scannerRef.current;
    if (s?.getState() === Html5QrcodeScannerState.SCANNING) s.pause(true);
  };
  const resumeCamera = () => {
    const s = scannerRef.current;
    if (s?.getState() === Html5QrcodeScannerState.PAUSED) s.resume();
  };

  const closeStage = useCallback(() => {
    clearTimeout(autoClose.current);
    stageOpen.current = false;
    setStage(null);
    // Let the exit animation clear the camera view first.
    setTimeout(resumeCamera, 450);
  }, []);

  const openStage = (next: StageState) => {
    clearTimeout(autoClose.current);
    stageOpen.current = true;
    if (next.phase === 'error') lastRef.current = { text: '', at: 0 };
    pauseCamera();
    setStage(next);
    if (next.phase === 'ready') playFound();
    else if (next.phase === 'welcomed') playWelcome();
    else playError();
    if (next.phase === 'welcomed') autoClose.current = setTimeout(closeStage, WELCOME_MS);
    if (next.phase === 'already' || next.phase === 'error') autoClose.current = setTimeout(closeStage, NOTICE_MS);
  };

  const handleDecoded = async (text: string) => {
    if (stageOpen.current) return;
    const now = Date.now();
    if (text === lastRef.current.text && now - lastRef.current.at < 4000) return;
    lastRef.current = { text, at: now };
    stageOpen.current = true; // block further decodes while the lookup is in flight
    await settle(await lookup(text));
  };

  /** A found ticket is checked in straight away: no confirm step for the admin. */
  const settle = async (outcome: ScanOutcome) => {
    if (outcome.status !== 'ready') return openStage(toStage(outcome));
    try {
      const result = await confirmAttendance(outcome.guest);
      if (result.status === 'ready') openStage({ phase: 'welcomed', guest: result.guest });
      else openStage(toStage(result));
    } catch {
      openStage({ phase: 'error', message: 'Kehadiran gagal dicatat. Periksa koneksi lalu scan ulang.' });
    }
  };

  const undo = async (id: string) => {
    lastRef.current = { text: '', at: 0 };
    try {
      await undoCheckIn(id);
    } catch {
      // The error banner in the store already explains what failed.
    }
    closeStage();
  };

  const start = async (mode: 'environment' | 'user' = facing): Promise<boolean> => {
    setCameraError('');
    try {
      const scanner = new Html5Qrcode(READER_ID, { verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: mode },
        { fps: 12, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.72); return { width: s, height: s }; } },
        handleDecoded,
        () => {},
      );
      setRunning(true);
      return true;
    } catch {
      scannerRef.current = null;
      setRunning(false);
      setCameraError('Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau pakai pencarian manual di bawah.');
      return false;
    }
  };

  const stop = async () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    setRunning(false);
    if (s && s.getState() !== Html5QrcodeScannerState.NOT_STARTED) await s.stop().catch(() => {});
  };

  /** Back camera ⇄ front camera. Falls back to the previous one if the other can't open. */
  const switchCamera = async () => {
    const next = facing === 'environment' ? 'user' : 'environment';
    setSwitching(true);
    await stop();
    if (await start(next)) setFacing(next);
    else await start(facing);
    setSwitching(false);
  };

  useEffect(() => () => {
    clearTimeout(autoClose.current);
    scannerRef.current?.stop().catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const matches = q.length >= 2
    ? guests.filter((g) => g.fullName.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)).slice(0, 6)
    : [];

  const submitManual = async (e: FormEvent) => {
    e.preventDefault();
    if (!q) return;
    const exact = matches.length === 1 ? lookupGuest(matches[0].id) : await lookup(query);
    await settle(exact);
    if (exact.status !== 'error') setQuery('');
  };

  const arrivals = useMemo(
    () => guests.filter((g) => g.checkedInAt).sort((a, b) => (b.checkedInAt! > a.checkedInAt! ? 1 : -1)).slice(0, 8),
    [guests],
  );

  return (
    <div className="bg-paper">
      <div className="scanbox scanbox--screen">
        <div className="scanbox__view">
          <div id={READER_ID} className="w-full [&_video]:!w-full [&_video]:object-cover" />
          {running && (
            <div className="scanbox__frame" aria-hidden="true">
              <span /><span /><span /><span />
              <i className="scanbox__laser" />
              <em className="scanbox__hint">Taruh QR di dalam bingkai</em>
            </div>
          )}
          {!running && (
            <div className="scanbox__idle">
              <div className="scanbox__blobs" aria-hidden="true">
                <i /><i /><i />
                <b style={{ left: '12%', animationDelay: '0s' }}>♪</b>
                <b style={{ left: '78%', animationDelay: '1.2s' }}>♫</b>
                <b style={{ left: '30%', animationDelay: '2.4s' }}>♩</b>
                <b style={{ left: '62%', animationDelay: '3.4s' }}>♬</b>
              </div>
              <div className="ticket">
                <div className="ticket__in">
                  <div className="ticket__qr" aria-hidden="true">
                    {QR_CELLS.map((on, i) => (
                      <span key={i} className={on ? 'on' : ''} style={{ animationDelay: `${(i % 9) * 0.12 + Math.floor(i / 9) * 0.05}s` }} />
                    ))}
                    {!cameraError && <i className="ticket__beam" />}
                  </div>
                  <p className="ticket__title">{cameraError ? 'Kamera mati' : 'Siap check-in?'}</p>
                  <p className="ticket__sub">
                    {cameraError ? 'Izinkan akses kamera, lalu coba lagi.' : 'Nyalain kamera, arahin ke QR tiket tamu.'}
                  </p>
                </div>
              </div>
            </div>
          )}
          {running && (
            <div className="scanbox__chrome" aria-hidden="true">
              <i className="bulbs bulbs--t" /><i className="bulbs bulbs--b" /><i className="bulbs bulbs--l" /><i className="bulbs bulbs--r" />
              <div className="marq marq--t"><span>{MARQ}{MARQ}</span></div>
              <div className="marq marq--b"><span>{MARQ}{MARQ}</span></div>
              <em className="sticker sticker--a">SCAN<br />ME!</em>
              <em className="sticker sticker--b">♪</em>
              <em className="sticker sticker--c">✦</em>
              <em className="sticker sticker--d">♫</em>
              <em className="pop pop--1">✦</em><em className="pop pop--2">♪</em><em className="pop pop--3">★</em>
              <em className="pop pop--4">♫</em><em className="pop pop--5">✦</em><em className="pop pop--6">★</em>
            </div>
          )}
          {running && <p className="scanbox__live"><span className="scanbox__dot" /> Siap scan</p>}
        </div>
        <div className="flex flex-col items-center gap-2 bg-ink p-4 text-paper">
          <p className="text-sm text-paper/70">Arahkan kamera ke QR tiket. Kehadiran langsung tercatat otomatis.</p>
          {running || switching ? (
            <div className="flex flex-wrap justify-center gap-2">
              <button className="pill pill--pink" onClick={() => void switchCamera()} disabled={switching}>
                <SwitchCamera className="h-5 w-5" /> {switching ? 'Mengganti…' : facing === 'environment' ? 'Kamera depan' : 'Kamera belakang'}
              </button>
              <button className="pill pill--paper" onClick={stop} disabled={switching}><XCircle className="h-5 w-5" /> Matikan kamera</button>
            </div>
          ) : (
            <button className="pill pill--pink" onClick={() => void start()}><ScanQrCode className="h-5 w-5" /> Mulai scan</button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
      {cameraError && (
        <p className="flex items-start gap-2 rounded-2xl border-2 border-ink bg-sun p-4 text-sm font-semibold">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" /> {cameraError}
        </p>
      )}

      <section className="rounded-3xl border-2 border-ink bg-white p-5">
        <h2 className="font-display text-2xl">Cari manual</h2>
        <p className="mt-1 text-sm text-ink/60">Kalau QR tidak terbaca: ketik nama atau Ticket ID, lalu pilih tamunya.</p>
        <form onSubmit={submitManual} className="mt-4 flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Nama atau Ticket ID</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" />
            <input
              className="w-full rounded-full border-2 border-ink bg-paper py-2.5 pl-9 pr-4 text-sm outline-none focus:shadow-hard-sm"
              placeholder="mis. Rina atau NEO-7KQ2M"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <button type="submit" className="pill">Cari</button>
        </form>
        {matches.length > 0 && (
          <ul className="mt-4 divide-y divide-ink/10 rounded-2xl border-2 border-ink">
            {matches.map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{g.fullName}</p>
                  <p className="font-mono text-xs text-ink/50">{g.id}</p>
                </div>
                {g.checkedInAt ? (
                  <span className="rounded-full bg-mint px-3 py-1 text-xs font-bold">Hadir {timeOf(g.checkedInAt)}</span>
                ) : (
                  <button
                    className="rounded-full border-2 border-ink bg-sun px-3 py-1 text-xs font-bold"
                    onClick={() => { void settle(lookupGuest(g.id)); setQuery(''); }}
                  >
                    Pilih
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border-2 border-ink bg-white p-5">
        <h2 className="font-display text-2xl">Baru datang</h2>
        {arrivals.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">Belum ada yang dikonfirmasi hadir.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            <AnimatePresence initial={false}>
              {arrivals.map((g) => (
                <motion.li
                  key={g.id}
                  layout
                  initial={{ opacity: 0, x: -24, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-paper px-3 py-2"
                >
                  <span className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink bg-mint">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{g.fullName}</span>
                  <span className="font-mono text-xs text-ink/60">{timeOf(g.checkedInAt)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      </div>
      <WelcomeStage state={stage} onConfirm={closeStage} onCancel={closeStage} onUndo={undo} onClose={closeStage} />
    </div>
  );
}
