import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import { AnimatePresence, motion } from 'framer-motion';
import { ScanQrCode, CheckCircle2, XCircle, AlertTriangle, Search, Undo2, CameraOff } from 'lucide-react';
import { useAdminStore, type ScanOutcome } from '../store/useAdminStore';
import { cn } from '../../../lib/cn';

const READER_ID = 'qr-reader';
const RESULT_MS = 2600;

/** Short beep + buzz so the door person knows without looking. */
function feedback(ok: boolean) {
  navigator.vibrate?.(ok ? 80 : [60, 60, 60]);
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = ok ? 880 : 220;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => ctx.close();
  } catch { /* no audio: fine */ }
}

function ResultCard({ outcome, onUndo }: { outcome: ScanOutcome; onUndo: (id: string) => void }) {
  const tone =
    outcome.status === 'admitted' ? 'bg-mint' : outcome.status === 'already' ? 'bg-sun' : 'bg-pink';
  const Icon = outcome.status === 'admitted' ? CheckCircle2 : outcome.status === 'already' ? AlertTriangle : XCircle;
  const title =
    outcome.status === 'admitted' ? 'Silakan masuk!' : outcome.status === 'already' ? 'Sudah masuk' : 'Tidak valid';

  return (
    <motion.div
      key={'guest' in outcome ? outcome.guest.id + outcome.status : outcome.message}
      initial={{ scale: 0.9, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ type: 'spring', stiffness: 400, damping: 26 }}
      className={cn('rounded-3xl border-2 border-ink p-6 shadow-hard', tone)}
      role="status"
    >
      <div className="flex items-start gap-4">
        <Icon className="h-10 w-10 flex-none" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-4xl leading-none">{title}</p>
          {'guest' in outcome ? (
            <>
              <p className="mt-3 truncate font-display text-3xl">{outcome.guest.fullName}</p>
              <p className="font-mono text-sm">{outcome.guest.id}</p>
              {outcome.status === 'already' && outcome.guest.checkedInAt && (
                <p className="mt-1 text-sm font-semibold">
                  Masuk jam {new Date(outcome.guest.checkedInAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}. Tiket ini sudah dipakai.
                </p>
              )}
              {outcome.status === 'admitted' && outcome.isNew && (
                <p className="mt-1 text-xs font-semibold opacity-70">Didaftarkan dari HP tamu, baru tercatat di perangkat ini.</p>
              )}
            </>
          ) : (
            <p className="mt-2 font-semibold">{outcome.message}</p>
          )}
        </div>
      </div>
      {outcome.status === 'admitted' && (
        <button className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4" onClick={() => onUndo(outcome.guest.id)}>
          <Undo2 className="h-4 w-4" /> Batalkan
        </button>
      )}
    </motion.div>
  );
}

export function ScannerTab() {
  const { guests, scan, checkIn, undoCheckIn, lastScan, clearScan } = useAdminStore();
  const [running, setRunning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [query, setQuery] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastRef = useRef({ text: '', at: 0 });
  const resumeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleDecoded = (text: string) => {
    const now = Date.now();
    if (text === lastRef.current.text && now - lastRef.current.at < 4000) return;
    lastRef.current = { text, at: now };
    const outcome = scan(text);
    feedback(outcome.status === 'admitted');

    const s = scannerRef.current;
    if (s?.getState() === Html5QrcodeScannerState.SCANNING) s.pause(true);
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      const sc = scannerRef.current;
      if (sc?.getState() === Html5QrcodeScannerState.PAUSED) sc.resume();
    }, RESULT_MS);
  };

  const start = async () => {
    setCameraError('');
    clearScan();
    try {
      const scanner = new Html5Qrcode(READER_ID, { verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 12, qrbox: (w, h) => { const s = Math.floor(Math.min(w, h) * 0.72); return { width: s, height: s }; } },
        handleDecoded,
        () => {},
      );
      setRunning(true);
    } catch {
      scannerRef.current = null;
      setRunning(false);
      setCameraError('Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau pakai pencarian manual di bawah.');
    }
  };

  const stop = async () => {
    clearTimeout(resumeTimer.current);
    const s = scannerRef.current;
    scannerRef.current = null;
    setRunning(false);
    if (s && s.getState() !== Html5QrcodeScannerState.NOT_STARTED) await s.stop().catch(() => {});
  };

  useEffect(() => () => {
    clearTimeout(resumeTimer.current);
    scannerRef.current?.stop().catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const matches = q.length >= 2
    ? guests.filter((g) => g.fullName.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)).slice(0, 6)
    : [];

  const submitManual = (e: FormEvent) => {
    e.preventDefault();
    if (!q) return;
    const outcome = scan(query);
    feedback(outcome.status === 'admitted');
    if (outcome.status !== 'error') setQuery('');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-5xl leading-none">Scanner pintu</h1>
        <p className="mt-2 text-sm text-ink/60">Arahkan kamera ke QR tiket. Tamu langsung tercatat masuk; QR yang sama tidak bisa dipakai dua kali.</p>
      </div>

      <div className="overflow-hidden rounded-3xl border-2 border-ink bg-ink shadow-hard">
        <div className="relative grid min-h-[300px] place-items-center">
          <div id={READER_ID} className="w-full [&_video]:!w-full [&_video]:object-cover" />
          {!running && (
            <div className="absolute inset-0 grid place-items-center text-paper/70">
              <div className="flex flex-col items-center gap-3">
                {cameraError ? <CameraOff className="h-10 w-10" /> : <ScanQrCode className="h-12 w-12" />}
                <p className="text-sm">{cameraError ? 'Kamera mati' : 'Kamera belum aktif'}</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-center gap-3 border-t-2 border-ink bg-paper p-4">
          {running ? (
            <button className="pill pill--paper" onClick={stop}><XCircle className="h-5 w-5" /> Matikan kamera</button>
          ) : (
            <button className="pill pill--pink" onClick={start}><ScanQrCode className="h-5 w-5" /> Mulai scan</button>
          )}
        </div>
      </div>

      {cameraError && (
        <p className="flex items-start gap-2 rounded-2xl border-2 border-ink bg-sun p-4 text-sm font-semibold">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" /> {cameraError}
        </p>
      )}

      <div aria-live="polite">
        <AnimatePresence mode="popLayout">
          {lastScan && <ResultCard outcome={lastScan} onUndo={undoCheckIn} />}
        </AnimatePresence>
      </div>

      <section className="rounded-3xl border-2 border-ink bg-white p-5">
        <h2 className="font-display text-2xl">Cari manual</h2>
        <p className="mt-1 text-sm text-ink/60">Kalau QR tidak terbaca: ketik nama atau Ticket ID tamu.</p>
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
          <button type="submit" className="pill">Cek ID</button>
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
                  <span className="rounded-full bg-mint px-3 py-1 text-xs font-bold">Sudah masuk</span>
                ) : (
                  <button
                    className="rounded-full border-2 border-ink bg-sun px-3 py-1 text-xs font-bold"
                    onClick={() => { checkIn(g.id); feedback(true); setQuery(''); }}
                  >
                    Check-in
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
