import { useRef } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { CalendarPlus } from 'lucide-react';
import { EVENT, EVENT_TIME, calendarUrl, eventDateParts, eventEnd, eventStart, formatEventDate } from '../../../constants/event';
import { useCountdown } from '../../../lib/useCountdown';
import { Note, Sparkle, Vinyl } from '../../../components/illustrations';

const ease = [0.16, 1, 0.3, 1] as const;

/** One digit that rolls up like a slot machine when it changes. */
function Roll({ value, still }: { value: string; still: boolean }) {
  if (still) return <span className="roll"><span className="roll__d">{value}</span></span>;
  return (
    <span className="roll">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="roll__d"
          initial={{ y: '105%' }}
          animate={{ y: '0%' }}
          exit={{ y: '-105%' }}
          transition={{ duration: 0.45, ease }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Tile({ label, value, tilt, bar, still }: { label: string; value: number; tilt: number; bar?: number; still: boolean }) {
  const text = String(value).padStart(2, '0');
  return (
    <motion.div
      className="cd__tile"
      style={{ rotate: tilt }}
      initial={still ? false : { y: 60, opacity: 0, rotate: tilt * 3 }}
      whileInView={{ y: 0, opacity: 1, rotate: tilt }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.8, ease, delay: Math.abs(tilt) * 0.04 }}
      whileHover={still ? undefined : { y: -8, rotate: 0 }}
    >
      <b className="cd__digits" aria-hidden="true">
        {[...text].map((ch, i) => <Roll key={i} value={ch} still={still} />)}
      </b>
      <span className="cd__label">{label}</span>
      {bar !== undefined && (
        <i
          className="cd__bar"
          aria-hidden="true"
          style={{ transform: `scaleX(${bar})`, transition: bar === 0 || still ? 'none' : 'transform 1s linear' }}
        />
      )}
    </motion.div>
  );
}

/** Countdown to doors-open, then a "we're live" and a thank-you state. */
export function Countdown() {
  const ref = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleIn = useInView(titleRef, { once: true, amount: 0.6 });
  const reduce = useReducedMotion() ?? false;
  const start = useRef(eventStart()).current;
  const end = useRef(eventEnd()).current;
  const parts = eventDateParts();
  const addToCalendar = calendarUrl();
  const state = useCountdown(start, end);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const backdropX = useTransform(smooth, [0, 1], ['8%', '-38%']);
  const vinylTurn = useTransform(smooth, [0, 1], [-90, 270]);

  if (!state || !parts) return null;

  const spoken = state.phase === 'before'
    ? `${state.days} hari ${state.hours} jam ${state.minutes} menit lagi`
    : state.phase === 'live' ? 'Acara sedang berlangsung' : 'Acara sudah selesai';

  const title = state.phase === 'before' ? ['SEBENTAR', 'LAGI!'] : state.phase === 'live' ? ["MIC'S", 'ON!'] : ['TERIMA', 'KASIH!'];

  return (
    <section ref={ref} id="hitung" className="cd" aria-labelledby="cd-title">
      <motion.p className="cd__backdrop" aria-hidden="true" style={reduce ? undefined : { x: backdropX }}>
        {parts.day} {parts.month} · {parts.day} {parts.month} · {parts.day} {parts.month}
      </motion.p>
      <motion.div className="cd__vinyl" aria-hidden="true" style={reduce ? undefined : { rotate: vinylTurn }}>
        <Vinyl />
      </motion.div>
      <Note className="cd__float cd__float--a" aria-hidden="true" />
      <Sparkle className="cd__float cd__float--b" aria-hidden="true" />
      <Note double className="cd__float cd__float--c" aria-hidden="true" />

      <div className="cd__inner">
        <p className="cd__kicker">
          <Sparkle aria-hidden="true" /> {formatEventDate()} · {EVENT_TIME}
        </p>

        <h2 id="cd-title" ref={titleRef} className="cd__title">
          {title.map((w, i) => (
            <span key={w} className="cd__mask">
              <motion.span
                className={i === 1 ? 'cd__word cd__word--pink' : 'cd__word'}
                initial={reduce ? false : { y: '105%' }}
                animate={{ y: titleIn || reduce ? '0%' : '105%' }}
                transition={{ duration: 0.9, ease, delay: i * 0.12 }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h2>

        <div role="timer" aria-label="Hitung mundur ke acara">
          <span className="sr-only">{spoken}</span>
          {state.phase === 'before' ? (
            <div className="cd__tiles">
              <Tile label="hari" value={state.days} tilt={-2.5} still={reduce} />
              <Tile label="jam" value={state.hours} tilt={1.8} still={reduce} />
              <Tile label="menit" value={state.minutes} tilt={-1.4} still={reduce} />
              <Tile label="detik" value={state.seconds} tilt={2.4} bar={state.seconds / 59} still={reduce} />
            </div>
          ) : (
            <motion.p
              className="cd__live"
              initial={reduce ? false : { scale: 0.6, rotate: -8, opacity: 0 }}
              animate={{ scale: 1, rotate: -3, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            >
              {state.phase === 'live' ? <><span className="cd__dot" /> Sedang berlangsung</> : 'Sampai jumpa di acara berikutnya'}
            </motion.p>
          )}
        </div>

        <p className="cd__where">
          {EVENT.venue.name}, {EVENT.venue.building}
        </p>

        {addToCalendar && state.phase !== 'over' && (
          <a className="pill pill--ink" href={addToCalendar} target="_blank" rel="noopener noreferrer">
            <CalendarPlus aria-hidden="true" size={20} /> Simpan ke kalender
          </a>
        )}
      </div>
    </section>
  );
}
