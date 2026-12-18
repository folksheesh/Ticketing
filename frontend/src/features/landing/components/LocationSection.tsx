import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';

const ease = [0.16, 1, 0.3, 1] as const;

/** A drawn, not-to-scale map. The real directions are one tap away in Google Maps. */
function MapArt() {
  const draw = (delay: number) => ({
    initial: { pathLength: 0 },
    whileInView: { pathLength: 1 },
    viewport: { once: true, amount: 0.4 },
    transition: { duration: 1.4, ease, delay },
  });

  return (
    <svg viewBox="0 0 480 480" className="map-art" role="img" aria-label="Peta ilustrasi: Sarinah di Jalan M.H. Thamrin">
      <rect width="480" height="480" fill="var(--paper)" />
      {/* city blocks */}
      {[
        [30, 30, 150, 110], [30, 170, 150, 130], [30, 330, 150, 120],
        [300, 30, 150, 160], [300, 250, 150, 200],
      ].map(([x, y, w, h], i) => (
        <motion.rect
          key={i} x={x} y={y} width={w} height={h} rx="14"
          fill={i === 3 ? 'var(--mint)' : '#f5e6cc'} stroke="var(--ink)" strokeWidth="3"
          initial={{ opacity: 0, scale: 0.85 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, ease, delay: 0.1 + i * 0.06 }}
          style={{ transformOrigin: `${x + w / 2}px ${y + h / 2}px` }}
        />
      ))}
      {/* main road: Thamrin */}
      <motion.path d="M240 -10 V 490" stroke="var(--ink)" strokeWidth="78" {...draw(0)} />
      <motion.path d="M240 -10 V 490" stroke="var(--sun)" strokeWidth="66" {...draw(0.05)} />
      <motion.path d="M240 -10 V 490" stroke="var(--ink)" strokeWidth="3" strokeDasharray="14 14" {...draw(0.4)} />
      {/* side street */}
      <motion.path d="M-10 228 H 490" stroke="var(--ink)" strokeWidth="44" {...draw(0.3)} />
      <motion.path d="M-10 228 H 490" stroke="#fff" strokeWidth="34" {...draw(0.35)} />
      <text x="252" y="420" fontFamily="Anton, Impact, sans-serif" fontSize="22" fill="var(--ink)" transform="rotate(-90 252 420)">JL. M.H. THAMRIN</text>
      {/* building label */}
      <text x="375" y="160" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="30" fill="var(--ink)">SARINAH</text>
      {/* pin */}
      <g className="map-pin">
        <circle className="map-pin__pulse" cx="375" cy="100" r="22" fill="var(--pink)" />
        <path d="M375 128c-26-30-38-48-38-64a38 38 0 0 1 76 0c0 16-12 34-38 64z" fill="var(--pink)" stroke="var(--ink)" strokeWidth="4" />
        <circle cx="375" cy="64" r="13" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" />
      </g>
    </svg>
  );
}

export function LocationSection() {
  const [copied, setCopied] = useState(false);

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
    ['Tempat', `${EVENT.venue.name}`],
    ['Alamat', EVENT.venue.address],
    ['Tanggal', formatEventDate()],
    ['Jam', EVENT_TIME],
  ];

  return (
    <section id="lokasi" className="location" aria-labelledby="location-title">
      <div className="location__copy">
        <motion.h2
          id="location-title"
          className="location__title"
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, ease }}
        >
          Ketemu di <em>Sarinah.</em>
        </motion.h2>

        <dl className="location__list">
          {rows.map(([k, v], i) => (
            <motion.div
              key={k}
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.6, ease, delay: 0.1 + i * 0.08 }}
            >
              <dt>{k}</dt>
              <dd>{v}</dd>
            </motion.div>
          ))}
        </dl>

        <div className="location__actions">
          <a className="pill pill--pink" href={EVENT.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
            Buka di Google Maps <ArrowUpRight aria-hidden="true" size={18} />
          </a>
          <button type="button" className="pill pill--paper" onClick={copy}>
            {copied ? <Check aria-hidden="true" size={18} /> : <Copy aria-hidden="true" size={18} />}
            {copied ? 'Tersalin' : 'Salin alamat'}
          </button>
          <span className="sr-only" aria-live="polite">{copied ? 'Alamat tersalin' : ''}</span>
        </div>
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
        <MapArt />
        <span className="location__map-tag">Tap buat rute ↗</span>
      </motion.a>
    </section>
  );
}
