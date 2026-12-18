import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router';
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { EVENT, EVENT_TIME, eventStart } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { Burst, Cassette, Microphone, Vinyl } from '../../../components/illustrations';

const ease = [0.16, 1, 0.3, 1] as const;

function useCountdown(target: Date | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return null;
  const diff = Math.max(0, target.getTime() - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
}

/** Round CTA that leans toward the pointer. */
function MagneticButton() {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 200, damping: 15 });
  const y = useSpring(my, { stiffness: 200, damping: 15 });

  const onMove = (e: ReactPointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - (r.left + r.width / 2)) * 0.35);
    my.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const reset = () => { mx.set(0); my.set(0); };

  return (
    <motion.div style={{ x, y }} className="magnet">
      <Link ref={ref} to={ROUTES.REGISTER} className="magnet__btn" onPointerMove={onMove} onPointerLeave={reset}>
        <span>Daftar</span>
        <span>sekarang</span>
        <span aria-hidden="true" className="magnet__arrow">→</span>
      </Link>
    </motion.div>
  );
}

export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const target = useRef(eventStart()).current;
  const countdown = useCountdown(target);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const pileY = useTransform(smooth, [0.4, 1], [160, 0]);
  const words = ["MIC'S", 'ON.'];

  return (
    <section ref={ref} className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title" className="closing__title">
        {words.map((w, i) => (
          <span key={w} className="closing__mask">
            <motion.span
              initial={{ y: '100%' }}
              whileInView={{ y: '0%' }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.9, ease, delay: i * 0.12 }}
            >
              {w}
            </motion.span>
          </span>
        ))}
      </h2>
      <p className="closing__sub">
        Kursinya cuma <b>{EVENT.capacity}</b>. Ambil punyamu, lalu sampai ketemu jam <b>{EVENT.startTime}</b>.
      </p>

      {countdown && (
        <div className="countdown" role="timer" aria-label="Hitung mundur ke acara">
          {([['hari', countdown.days], ['jam', countdown.hours], ['menit', countdown.minutes], ['detik', countdown.seconds]] as const).map(([label, v]) => (
            <div key={label}><b>{String(v).padStart(2, '0')}</b><span>{label}</span></div>
          ))}
        </div>
      )}

      <MagneticButton />

      <footer className="site-footer">
        <motion.div className="site-footer__pile" aria-hidden="true" style={reduce ? undefined : { y: pileY }}>
          <Vinyl className="pile-item pile-item--vinyl spin-slow" />
          <Cassette className="pile-item pile-item--tape" />
          <Microphone className="pile-item pile-item--mic" />
          <Burst className="pile-item pile-item--burst">
            <text x="100" y="112" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="34" fill="var(--ink)">ENCORE</text>
          </Burst>
        </motion.div>
        <p className="site-footer__brand" aria-hidden="true">NEO20</p>
        <div className="site-footer__row">
          <span>{EVENT.name} · {EVENT.title}</span>
          <span>{EVENT.venue.name} · {EVENT_TIME}</span>
        </div>
      </footer>
    </section>
  );
}
