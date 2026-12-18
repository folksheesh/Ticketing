import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { OutfitPart } from './Mannequin3D';

// three.js is heavy: it loads only when this section nears the screen.
const Mannequin3D = lazy(() => import('./Mannequin3D'));

const ease = [0.16, 1, 0.3, 1] as const;

const ITEMS: { part: Exclude<OutfitPart, 'all'>; name: string; note: string; swatch: string }[] = [
  { part: 'shirt', name: 'Kemeja putih', note: 'Lengan panjang, kerahnya rapi. Dikeluarin juga boleh.', swatch: '#fbfaf6' },
  { part: 'pants', name: 'Celana krem', note: 'Warna krem atau khaki, model lurus aja.', swatch: '#d9c8a6' },
  { part: 'shoes', name: 'Sepatu bebas', note: 'Pantofel, sneakers, bebas. Yang penting nyaman buat jingkrak.', swatch: '#9a9aa8' },
];

export function DressCode() {
  const reduce = useReducedMotion() ?? false;
  const [active, setActive] = useState<OutfitPart>('all');
  const [near, setNear] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Hover devices zoom on hover, so a click just keeps it; touch screens tap to zoom and tap again to reset.
  const toggle = (p: Exclude<OutfitPart, 'all'>) => {
    const hover = window.matchMedia('(hover: hover)').matches;
    setActive((cur) => (!hover && cur === p ? 'all' : p));
  };

  return (
    <section ref={ref} id="dresscode" className="dress" aria-labelledby="dress-title">
      <div className="dress__copy">
        <motion.p className="dress__kicker" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease }}>
          Mau pakai apa?
        </motion.p>
        <motion.h2
          id="dress-title"
          className="dress__title"
          initial="hide"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          transition={{ staggerChildren: 0.12 }}
        >
          {['DRESS', 'CODE'].map((w) => (
            <span key={w} className="dress__mask">
              <motion.span variants={{ hide: { y: '105%' }, show: { y: '0%' } }} transition={{ duration: 0.9, ease }}>
                {w}
              </motion.span>
            </span>
          ))}
        </motion.h2>
        <p className="dress__lead">Smart casual: rapi tapi tetap santai, biar enak jingkrak di depan mic.</p>

        <ul className="dress__list">
          {ITEMS.map((it) => (
            <li key={it.part}>
              <button
                type="button"
                className={`dress__item${active === it.part ? ' is-active' : ''}`}
                aria-pressed={active === it.part}
                onClick={() => toggle(it.part)}
                onMouseEnter={() => setActive(it.part)}
                onMouseLeave={() => setActive('all')}
                onFocus={() => setActive(it.part)}
                onBlur={() => setActive('all')}
              >
                <span className="dress__swatch" style={{ background: it.swatch }} aria-hidden="true" />
                <span className="dress__item-text">
                  <b>{it.name}</b>
                  <span>{it.note}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="dress__hint">Geser buat muter modelnya. Tap item buat zoom.</p>
      </div>

      <div className="dress__stage">
        {near ? (
          <Suspense fallback={<p className="dress__loading">Memuat model 3D…</p>}>
            <Mannequin3D active={active} reduceMotion={reduce} />
          </Suspense>
        ) : (
          <p className="dress__loading">Memuat model 3D…</p>
        )}
      </div>
    </section>
  );
}
