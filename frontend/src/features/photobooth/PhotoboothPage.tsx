import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, CameraOff, Download, RefreshCcw, SwitchCamera, X } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { LAYOUTS, TEMPLATES, composeStrip, grabFrame, type Layout, type LayoutId, type Template } from './strip';
import '../../styles/photobooth.css';

type Phase = 'off' | 'live' | 'shooting' | 'result';

const COUNTDOWN = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Tiny schematic of each layout for the picker. */
function LayoutIcon({ id }: { id: LayoutId }) {
  const r = (x: number, y: number, w: number, h: number, rot = 0) => (
    <rect x={x} y={y} width={w} height={h} rx="2" transform={rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined} />
  );
  return (
    <svg viewBox="0 0 48 56" aria-hidden="true" className="layout-icon" fill="currentColor">
      <rect x="1" y="1" width="46" height="54" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      {id === 'strip' && <>{r(12, 5, 24, 10)}{r(12, 18, 24, 10)}{r(12, 31, 24, 10)}{r(12, 44, 24, 7)}</>}
      {id === 'grid' && <>{r(7, 8, 16, 16)}{r(25, 8, 16, 16)}{r(7, 27, 16, 16)}{r(25, 27, 16, 16)}</>}
      {id === 'polaroid' && <>{r(6, 7, 17, 20, -8)}{r(26, 8, 17, 20, 7)}{r(7, 29, 17, 20, 6)}{r(26, 30, 17, 20, -7)}</>}
      {id === 'film' && <><rect x="9" y="3" width="30" height="50" fill="currentColor" opacity="0.25" />{r(14, 6, 20, 10)}{r(14, 20, 20, 10)}{r(14, 34, 20, 10)}{r(14, 47, 20, 4)}</>}
      {id === 'poster' && <>{r(7, 6, 34, 30)}<rect x="7" y="40" width="34" height="8" rx="2" opacity="0.5" /></>}
    </svg>
  );
}

export function PhotoboothPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runRef = useRef(0);
  const [phase, setPhase] = useState<Phase>('off');
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState('');
  const [tpl, setTpl] = useState<Template>(TEMPLATES[0]);
  const [layout, setLayout] = useState<Layout>(LAYOUTS[0]);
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

  const build = async (raw: HTMLCanvasElement[], t: Template, l: Layout) => {
    setBusy(true);
    try {
      const blob = await composeStrip(raw, t, l.id);
      setResult({ blob, url: URL.createObjectURL(blob) });
      setPhase('result');
    } catch {
      setError('Gagal bikin fotonya. Coba ulang ya.');
      setPhase('live');
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const id = ++runRef.current;
    const got: HTMLCanvasElement[] = [];
    setThumbs([]);
    setShots([]);
    setPhase('shooting');
    for (let i = 0; i < layout.shots; i++) {
      setShotNo(i + 1);
      for (let n = COUNTDOWN; n > 0; n--) {
        setCount(n);
        await sleep(1000);
        if (runRef.current !== id) return;
      }
      setCount(0);
      const frame = grabFrame(video, facing === 'user');
      got.push(frame);
      setThumbs((t) => [...t, frame.toDataURL('image/jpeg', 0.6)]);
      setFlash((x) => x + 1);
      await sleep(650);
      if (runRef.current !== id) return;
    }
    setShots(got);
    await build(got, tpl, layout);
  };

  /** Changing any option after the shoot re-composes instantly without retaking. */
  const rebuild = (t: Template, l: Layout) => {
    if (phase === 'result' && shots.length) {
      if (l.shots !== shots.length) { // layout needs a different number of photos
        setResult(null);
        setThumbs([]);
        setShots([]);
        setPhase('live');
        return;
      }
      void build(shots, t, l);
    }
  };
  const pickTpl = (t: Template) => { setTpl(t); rebuild(t, layout); };
  const pickLayout = (l: Layout) => { setLayout(l); rebuild(tpl, l); };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `neo20-photobooth-${layout.id}-${Date.now()}.png`;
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
  const locked = phase === 'shooting';

  return (
    <main className="booth" style={{ ['--tpl-bg' as string]: tpl.bg, ['--tpl-accent' as string]: tpl.accent, ['--tpl-accent2' as string]: tpl.accent2 }}>
      <header className="booth__top">
        <Link to={ROUTES.HOME} className="pill pill--paper booth__back">← Beranda</Link>
        <p className="booth__kicker">NEO20 · Karaoke Day</p>
      </header>

      <h1 className="booth__title">
        <span>PHOTO</span><span className="booth__title-b">BOOTH</span>
      </h1>
      <p className="booth__lead">Pilih bingkai, pose, dan biarkan kamera jepret otomatis. Hasilnya langsung bisa kamu download.</p>

      <section className="booth__machine" aria-label="Photobooth">
        <i className="booth__light" aria-hidden="true" />
        <div className="booth__frame">
          <i className="booth__star booth__star--a" aria-hidden="true">✦</i>
          <i className="booth__star booth__star--b" aria-hidden="true">✦</i>

          <div className="booth__screen" data-phase={phase} data-layout={layout.id}>
            <video
              ref={videoRef}
              className="booth__video"
              playsInline
              muted
              autoPlay
              style={{ opacity: showVideo ? 1 : 0, transform: facing === 'user' ? 'scaleX(-1)' : undefined }}
            />

            {showVideo && (
              <div className={`booth__overlay booth__overlay--${layout.id}`} data-theme={tpl.motif} aria-hidden="true">
                {tpl.emoji.map((e, i) => <i key={`${tpl.id}${i}`} className={`ov-emoji ov-emoji--${i}`}>{e}</i>)}
                <span className="ov-corner ov-corner--tl" /><span className="ov-corner ov-corner--tr" />
                <span className="ov-corner ov-corner--bl" /><span className="ov-corner ov-corner--br" />
                <b className="ov-tag">NEO<span>20</span> · {layout.name}</b>
                <b className="ov-tag ov-tag--b">{layout.shots === 1 ? '1 FOTO' : `${layout.shots} FOTO`}</b>
              </div>
            )}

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
                <div className="booth__badge">Foto {shotNo}/{layout.shots}</div>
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
                key={result.url}
                src={result.url}
                alt="Hasil foto photobooth NEO20"
                className="booth__strip"
                initial={{ y: -30, opacity: 0, rotate: -2 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14 }}
              />
            )}
            {busy && phase === 'result' && <div className="booth__busy">Nyusun ulang…</div>}

            <AnimatePresence>
              {flash > 0 && phase === 'shooting' && (
                <motion.i key={flash} className="booth__flash" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="booth__thumbs" style={{ gridTemplateColumns: `repeat(${layout.shots}, minmax(0, 1fr))`, maxWidth: layout.shots === 1 ? '9rem' : undefined }} aria-hidden="true">
          {Array.from({ length: layout.shots }).map((_, i) => (
            <span key={i} className={thumbs[i] ? 'on' : ''}>
              {thumbs[i] ? <img src={thumbs[i]} alt="" /> : i + 1}
            </span>
          ))}
        </div>
      </section>

      <section className="booth__panel" aria-label="Pengaturan">
        <fieldset disabled={locked}>
          <legend>1 · Bingkai</legend>
          <div className="booth__layouts" role="radiogroup" aria-label="Bingkai">
            {LAYOUTS.map((l) => (
              <button key={l.id} role="radio" aria-checked={layout.id === l.id} className={layout.id === l.id ? 'is-on' : ''} onClick={() => pickLayout(l)}>
                <LayoutIcon id={l.id} />
                <strong>{l.name}</strong>
                <small>{l.hint}</small>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset disabled={locked}>
          <legend>2 · Tema bingkai</legend>
          <div className="booth__chips" role="radiogroup" aria-label="Warna">
            {TEMPLATES.map((t) => (
              <button key={t.id} role="radio" aria-checked={tpl.id === t.id} className={tpl.id === t.id ? 'is-on' : ''} onClick={() => pickTpl(t)}>
                <i style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }}>{t.glyph}</i>
                {t.name}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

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
            <button className="pill pill--paper" onClick={again}><RefreshCcw size={18} /> Foto ulang</button>
          </>
        )}
      </div>
      {error && phase !== 'off' && <p className="booth__error">{error}</p>}
      {phase === 'result' && <p className="booth__note">Kalau nggak otomatis ke-download di HP, tahan lama gambarnya lalu pilih Simpan.</p>}
      <p className="booth__note">Fotomu nggak diupload ke mana-mana. Semuanya diproses di HP kamu aja.</p>
    </main>
  );
}
