import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, CameraOff, Download, RefreshCcw, SwitchCamera, X } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { SHOTS, TEMPLATES, composeStrip, grabFrame, type Template } from './strip';
import '../../styles/photobooth.css';

type Phase = 'off' | 'live' | 'shooting' | 'result';

const COUNTDOWN = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function PhotoboothPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runRef = useRef(0);
  const [phase, setPhase] = useState<Phase>('off');
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState('');
  const [tpl, setTpl] = useState<Template>(TEMPLATES[0]);
  const [count, setCount] = useState(0);
  const [shotNo, setShotNo] = useState(0);
  const [flash, setFlash] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [shots, setShots] = useState<HTMLCanvasElement[]>([]);
  const [result, setResult] = useState<{ url: string; blob: Blob } | null>(null);
  const [busy, setBusy] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async (mode: 'user' | 'environment') => {
    setError('');
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini nggak support kamera. Coba buka lewat Chrome atau Safari.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => undefined);
      }
      setPhase('live');
    } catch {
      setPhase('off');
      setError('Kameranya nggak bisa dibuka. Izinkan akses kamera di browser, terus coba lagi.');
    }
  }, [stopCamera]);

  useEffect(() => () => { runRef.current++; stopCamera(); }, [stopCamera]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const flip = () => {
    const next = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    void startCamera(next);
  };

  const cancel = () => {
    runRef.current++;
    setCount(0);
    setThumbs([]);
    setPhase('live');
  };

  const start = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const id = ++runRef.current;
    const got: HTMLCanvasElement[] = [];
    setThumbs([]);
    setShots([]);
    setPhase('shooting');
    for (let i = 0; i < SHOTS; i++) {
      setShotNo(i + 1);
      for (let n = COUNTDOWN; n > 0; n--) {
        setCount(n);
        await sleep(1000);
        if (runRef.current !== id) return;
      }
      setCount(0);
      const frame = grabFrame(video);
      got.push(frame);
      setThumbs((t) => [...t, frame.toDataURL('image/jpeg', 0.6)]);
      setFlash((f) => f + 1);
      await sleep(650);
      if (runRef.current !== id) return;
    }
    setShots(got);
    setBusy(true);
    try {
      const blob = await composeStrip(got, tpl);
      if (runRef.current !== id) return;
      setResult({ blob, url: URL.createObjectURL(blob) });
      setPhase('result');
    } catch {
      setError('Gagal bikin strip fotonya. Coba ulang ya.');
      setPhase('live');
    } finally {
      setBusy(false);
    }
  };

  const changeTemplate = async (t: Template) => {
    setTpl(t);
    if (phase === 'result' && shots.length) {
      setBusy(true);
      const blob = await composeStrip(shots, t);
      setResult({ blob, url: URL.createObjectURL(blob) });
      setBusy(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `neo20-photobooth-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const again = () => {
    setResult(null);
    setThumbs([]);
    setShots([]);
    setPhase('live');
  };

  const showVideo = phase === 'live' || phase === 'shooting';

  return (
    <main className="booth" style={{ ['--tpl-bg' as string]: tpl.bg, ['--tpl-accent' as string]: tpl.accent }}>
      <header className="booth__top">
        <Link to={ROUTES.HOME} className="pill pill--paper booth__back">← Beranda</Link>
        <p className="booth__kicker">NEO20 · Karaoke Day</p>
      </header>

      <h1 className="booth__title">
        <span>PHOTO</span><span className="booth__title-b">BOOTH</span>
      </h1>
      <p className="booth__lead">Gaya sebebas-bebasnya. Kamera jepret otomatis 4 kali, tinggal pose. Terus download deh.</p>

      <section className="booth__machine" aria-label="Photobooth">
        <i className="booth__light" aria-hidden="true" />
        <div className="booth__frame">
          <i className="booth__star booth__star--a" aria-hidden="true">✦</i>
          <i className="booth__star booth__star--b" aria-hidden="true">✦</i>

          <div className="booth__screen" data-phase={phase}>
            <video ref={videoRef} className="booth__video" playsInline muted autoPlay style={{ opacity: showVideo ? 1 : 0, transform: facing === 'user' ? 'scaleX(-1)' : undefined }} />

            {phase === 'off' && (
              <div className="booth__idle">
                <motion.div animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
                  {error ? <CameraOff size={54} /> : <Camera size={54} />}
                </motion.div>
                <p>{error || 'Siap gaya? Nyalain kameranya dulu.'}</p>
                <button className="pill pill--pink" onClick={() => void startCamera(facing)}>
                  <Camera size={18} /> Nyalain kamera
                </button>
              </div>
            )}

            {phase === 'live' && <i className="booth__guide" aria-hidden="true" />}

            {phase === 'shooting' && (
              <>
                <div className="booth__badge">Foto {shotNo}/{SHOTS}</div>
                <AnimatePresence mode="popLayout">
                  {count > 0 && (
                    <motion.span
                      key={`${shotNo}-${count}`}
                      className="booth__count"
                      initial={{ scale: 2.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {count}
                    </motion.span>
                  )}
                </AnimatePresence>
                {count === 0 && <span className="booth__say">Cheese!</span>}
                <button className="booth__cancel" onClick={cancel} aria-label="Batalkan"><X size={18} /></button>
              </>
            )}

            {phase === 'result' && result && (
              <motion.img
                src={result.url}
                alt="Hasil strip foto NEO20"
                className="booth__strip"
                initial={{ y: -40, opacity: 0, rotate: -3 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14 }}
              />
            )}

            <AnimatePresence>
              {flash > 0 && phase === 'shooting' && (
                <motion.i key={flash} className="booth__flash" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="booth__thumbs" aria-hidden="true">
          {Array.from({ length: SHOTS }).map((_, i) => (
            <span key={i} className={thumbs[i] ? 'on' : ''}>
              {thumbs[i] ? <img src={thumbs[i]} alt="" style={{ transform: 'none' }} /> : i + 1}
            </span>
          ))}
        </div>
      </section>

      <div className="booth__templates" role="radiogroup" aria-label="Template">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            role="radio"
            aria-checked={tpl.id === t.id}
            className={tpl.id === t.id ? 'is-on' : ''}
            onClick={() => void changeTemplate(t)}
          >
            <i style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }} />
            {t.name}
          </button>
        ))}
      </div>

      <div className="booth__actions">
        {phase === 'live' && (
          <>
            <button className="pill pill--pink booth__go" onClick={() => void start()}>
              <Camera size={20} /> Mulai · timer {COUNTDOWN} detik
            </button>
            <button className="pill pill--paper" onClick={flip} aria-label="Ganti kamera"><SwitchCamera size={18} /></button>
          </>
        )}
        {phase === 'result' && (
          <>
            <button className="pill pill--pink booth__go" onClick={download} disabled={busy}>
              <Download size={20} /> Download foto
            </button>
            <button className="pill pill--paper" onClick={again}><RefreshCcw size={18} /> Ulang</button>
          </>
        )}
        {phase === 'shooting' && busy && <p className="booth__note">Lagi nyusun stripnya…</p>}
      </div>
      {error && phase !== 'off' && <p className="booth__error">{error}</p>}
      <p className="booth__note">Fotomu nggak diupload ke mana-mana. Semuanya diproses di HP kamu aja.</p>
    </main>
  );
}
