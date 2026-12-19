import { useEffect, useRef, useState, type ReactNode, type SVGProps } from 'react';
import { motion, motionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';
import { useScrollStops } from '../../../lib/smoothScroll';

const ease = [0.16, 1, 0.3, 1] as const;
const ZERO = motionValue(0);

/**
 * Pinned (wide screens): the map draws itself as you scroll, the pin lands, then the details
 * appear, and the page rests after the map is drawn and again once everything is shown.
 * Unpinned (narrow screens, reduced motion): the same things animate in as they come into view.
 *
 * Progress beats:  0 – .3 roads draw · .3 – .42 pin lands · .42 – .55 hold · .55 – .9 details · .9 – 1 hold
 */
const STOPS = [0.46, 1];
const LANDING = 0.46;
const NO_STOPS: number[] = [];

type Draw = SVGProps<SVGPathElement> & { p?: MotionValue<number>; from: number; to: number; delay?: number };

/** A road that draws itself: scroll-driven when pinned, on entering the view otherwise. */
function MapPath({ p, from, to, delay = 0, ...rest }: Draw) {
  const length = useTransform(p ?? ZERO, [from, to], [0, 1]);
  if (p) return <motion.path {...(rest as object)} style={{ pathLength: length }} />;
  return (
    <motion.path
      {...(rest as object)}
      initial={{ pathLength: 0 }}
      whileInView={{ pathLength: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 1.4, ease, delay }}
    />
  );
}

function MapBlock({ p, from, to, delay = 0, x, y, w, h, fill }: {
  p?: MotionValue<number>; from: number; to: number; delay?: number; x: number; y: number; w: number; h: number; fill: string;
}) {
  const o = useTransform(p ?? ZERO, [from, to], [0, 1]);
  const s = useTransform(p ?? ZERO, [from, to], [0.85, 1]);
  const common = {
    x, y, width: w, height: h, rx: 14, fill, stroke: 'var(--ink)', strokeWidth: 3,
    style: { transformOrigin: `${x + w / 2}px ${y + h / 2}px` },
  };
  if (p) return <motion.rect {...common} style={{ ...common.style, opacity: o, scale: s }} />;
  return (
    <motion.rect
      {...common}
      initial={{ opacity: 0, scale: 0.85 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.6, ease, delay }}
    />
  );
}

/** The pin drops onto Djakarta Theater (scroll-driven), then keeps hopping on its own. */
function Pin({ p }: { p?: MotionValue<number> }) {
  const y = useTransform(p ?? ZERO, [0.3, 0.42], [-260, 0]);
  const o = useTransform(p ?? ZERO, [0.3, 0.34], [0, 1]);
  const pin = (
    <g className="map-pin">
      <circle className="map-pin__pulse" cx="375" cy="100" r="22" fill="var(--pink)" />
      <path d="M375 128c-26-30-38-48-38-64a38 38 0 0 1 76 0c0 16-12 34-38 64z" fill="var(--pink)" stroke="var(--ink)" strokeWidth="4" />
      <circle cx="375" cy="64" r="13" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" />
    </g>
  );
  return p ? <motion.g style={{ y, opacity: o }}>{pin}</motion.g> : pin;
}

/** A drawn, not-to-scale map. The real directions are one tap away in Google Maps. */
function MapArt({ p }: { p?: MotionValue<number> }) {
  const blocks: [number, number, number, number][] = [
    [30, 30, 150, 110], [30, 170, 150, 130], [30, 330, 150, 120],
    [300, 30, 150, 160], [300, 250, 150, 200],
  ];
  const label = useTransform(p ?? ZERO, [0.24, 0.32], [0, 1]);

  return (
    <svg viewBox="0 0 480 480" className="map-art" role="img" aria-label="Peta ilustrasi: Djakarta Theater di Jalan M.H. Thamrin">
      <rect width="480" height="480" fill="var(--paper)" />
      {blocks.map(([x, y, w, h], i) => (
        <MapBlock key={i} p={p} from={i * 0.03} to={0.12 + i * 0.03} delay={0.1 + i * 0.06}
          x={x} y={y} w={w} h={h} fill={i === 3 ? 'var(--mint)' : '#f5e6cc'} />
      ))}
      {/* main road: Thamrin */}
      <MapPath p={p} from={0.02} to={0.22} d="M240 -10 V 490" stroke="var(--ink)" strokeWidth="78" />
      <MapPath p={p} from={0.04} to={0.24} delay={0.05} d="M240 -10 V 490" stroke="var(--sun)" strokeWidth="66" />
      <MapPath p={p} from={0.12} to={0.28} delay={0.4} d="M240 -10 V 490" stroke="var(--ink)" strokeWidth="3" strokeDasharray="14 14" />
      {/* side street */}
      <MapPath p={p} from={0.1} to={0.26} delay={0.3} d="M-10 228 H 490" stroke="var(--ink)" strokeWidth="44" />
      <MapPath p={p} from={0.12} to={0.28} delay={0.35} d="M-10 228 H 490" stroke="#fff" strokeWidth="34" />
      <text x="252" y="420" fontFamily="Anton, Impact, sans-serif" fontSize="22" fill="var(--ink)" transform="rotate(-90 252 420)">JL. M.H. THAMRIN</text>
      {p ? (
        <motion.text x="375" y="160" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="21" fill="var(--ink)" style={{ opacity: label }}>DJAKARTA THEATER</motion.text>
      ) : (
        <text x="375" y="160" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="21" fill="var(--ink)">DJAKARTA THEATER</text>
      )}
      <Pin p={p} />
    </svg>
  );
}

/** Scroll-driven when pinned, on entering the view otherwise. */
function Reveal({ p, from, to, x = 0, y = 40, delay = 0, className, children }: {
  p?: MotionValue<number>; from: number; to: number; x?: number; y?: number; delay?: number; className?: string; children: ReactNode;
}) {
  const o = useTransform(p ?? ZERO, [from, to], [0, 1]);
  const dx = useTransform(p ?? ZERO, [from, to], [x, 0]);
  const dy = useTransform(p ?? ZERO, [from, to], [y, 0]);
  if (p) return <motion.div className={className} style={{ opacity: o, x: dx, y: dy }}>{children}</motion.div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.7, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Pinned only on wide screens with motion allowed: the stage needs a full viewport to hold everything. */
function usePinned() {
  const reduce = useReducedMotion();
  const query = '(min-width: 861px)';
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide && !reduce;
}

export function LocationSection() {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const pinned = usePinned();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const spring = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.3 });
  const p = pinned ? spring : undefined;
  useScrollStops(ref, pinned ? STOPS : NO_STOPS);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${EVENT.venue.name}, ${EVENT.venue.address}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked: the address is on screen anyway */
    }
  };

  const rows: [string, string][] = [
    ['Tempat', EVENT.venue.name],
    ['Lantai', EVENT.venue.building],
    ['Alamat', EVENT.venue.address],
    ['Tanggal', formatEventDate()],
    ['Jam', EVENT_TIME],
  ];

  return (
    <section
      ref={ref}
      id="lokasi"
      className={pinned ? 'location location--pinned' : 'location'}
      data-landing={pinned ? LANDING : undefined}
      aria-labelledby="location-title"
    >
      <div className="location__stage">
        <div className="location__copy">
          <motion.h2
            id="location-title"
            className="location__title"
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.9, ease }}
          >
            Ketemu di <em>Djakarta Theater.</em>
          </motion.h2>

          <dl className="location__list">
            {rows.map(([k, v], i) => (
              <Reveal key={k} p={p} from={0.55 + i * 0.07} to={0.63 + i * 0.07} x={-30} y={0} delay={0.1 + i * 0.08}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </Reveal>
            ))}
          </dl>

          <Reveal p={p} from={0.86} to={0.93} y={24} delay={0.4} className="location__actions">
            <a className="pill pill--pink" href={EVENT.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
              Buka di Google Maps <ArrowUpRight aria-hidden="true" size={18} />
            </a>
            <button type="button" className="pill pill--paper" onClick={copy}>
              {copied ? <Check aria-hidden="true" size={18} /> : <Copy aria-hidden="true" size={18} />}
              {copied ? 'Tersalin' : 'Salin alamat'}
            </button>
            <span className="sr-only" aria-live="polite">{copied ? 'Alamat tersalin' : ''}</span>
          </Reveal>
        </div>

        <motion.a
          href={EVENT.venue.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="location__map"
          aria-label="Buka lokasi di Google Maps"
          initial={{ rotate: 6, y: 80, opacity: 0 }}
          whileInView={{ rotate: 2, y: 0, opacity: 1 }}
          whileHover={{ rotate: 0, scale: 1.015 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease }}
        >
          <MapArt p={p} />
          <span className="location__map-tag">Tap buat rute ↗</span>
        </motion.a>
      </div>
    </section>
  );
}
