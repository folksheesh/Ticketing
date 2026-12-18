import { useRef } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { CircleText, Microphone, Note, Sparkle, Vinyl } from '../../../components/illustrations';

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.35 });

  // Scroll-driven stage: the record turns and grows, the mic swings down, the copy lifts away.
  const vinylTurn = useTransform(p, [0, 1], [0, 420]);
  const vinylScale = useTransform(p, [0, 1], [1, 1.28]);
  const vinylX = useTransform(p, [0, 1], ['0%', '-14%']);
  const micTurn = useTransform(p, [0, 1], [-24, 14]);
  const micY = useTransform(p, [0, 1], ['-4%', '22%']);
  const cord = useTransform(p, [0, 1], [0.12, 1]);
  const copyY = useTransform(p, [0, 1], [0, -90]);
  const copyFade = useTransform(p, [0, 0.85], [1, 0.25]);
  const noteA = useTransform(p, [0, 1], [0, -260]);
  const noteB = useTransform(p, [0, 1], [0, -420]);
  const noteC = useTransform(p, [0, 1], [0, -160]);
  const titleX = useTransform(p, [0, 1], ['0%', '-6%']);

  const show = ready || reduce;
  const letters = EVENT.short.split('');

  return (
    <section ref={ref} className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__stage">
        <motion.div className="hero__copy" style={reduce ? undefined : { y: copyY, opacity: copyFade }}>
          <motion.p
            className="hero__date"
            initial={{ opacity: 0, y: 20 }}
            animate={show ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, ease, delay: 0.05 }}
          >
            {formatEventDate()} · {EVENT_TIME}
          </motion.p>

          <motion.p
            className="hero__kicker"
            initial={{ opacity: 0, y: 20 }}
            animate={show ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, ease, delay: 0.1 }}
          >
            <Sparkle className="hero__kicker-star" /> {EVENT.name} · {EVENT.title}
          </motion.p>

          <h1 id="hero-title" className="hero__title">
            <span className="sr-only">{EVENT.name}: {EVENT.title}</span>
            <motion.span className="hero__title-row" aria-hidden="true" style={reduce ? undefined : { x: titleX }}>
              {letters.map((ch, i) => (
                <span key={i} className="hero__letter-mask">
                  <motion.span
                    className="hero__letter"
                    initial={{ y: '105%' }}
                    animate={show ? { y: '0%' } : undefined}
                    transition={{ duration: 0.9, ease, delay: 0.15 + i * 0.06 }}
                  >
                    {ch}
                  </motion.span>
                </span>
              ))}
            </motion.span>
            <span className="hero__letter-mask" aria-hidden="true">
              <motion.span
                className="hero__title-outline"
                initial={{ y: '105%' }}
                animate={show ? { y: '0%' } : undefined}
                transition={{ duration: 0.9, ease, delay: 0.5 }}
              >
                KARAOKE
              </motion.span>
            </span>
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={show ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.8, ease, delay: 0.75 }}
          >
            <p className="hero__tag">Nyanyi seolah di kamar mandi.</p>
            <p className="hero__joke">Karoke karokoe, ora karoke ora seru!</p>
            <ul className="hero__chips">
              <li><Clock3 aria-hidden="true" /> {EVENT_TIME}</li>
              <li><MapPin aria-hidden="true" /> {EVENT.venue.name}, {EVENT.venue.building}</li>
            </ul>
            <Link to={ROUTES.REGISTER} className="pill hero__cta">
              Ambil tiketmu <span aria-hidden="true">→</span>
            </Link>
          </motion.div>
        </motion.div>

        <motion.div
          className="hero__art"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.7, rotate: -20 }}
          animate={show ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
          transition={{ duration: 1.2, ease, delay: 0.25 }}
        >
          <motion.div className="hero__vinyl" style={reduce ? undefined : { rotate: vinylTurn, scale: vinylScale, x: vinylX }}>
            <Vinyl className="spin-slow" />
          </motion.div>

          <svg className="hero__cord" viewBox="0 0 400 600" fill="none">
            <motion.path
              d="M210 300 C 230 420, 120 430, 150 520 S 320 560, 290 640"
              stroke="var(--ink)"
              strokeWidth="9"
              strokeLinecap="round"
              style={reduce ? undefined : { pathLength: cord }}
            />
          </svg>

          <motion.div className="hero__mic" style={reduce ? undefined : { rotate: micTurn, y: micY }}>
            <Microphone />
          </motion.div>

          <div className="hero__badge">
            <CircleText className="spin-slow-reverse" text="SING LOUD · NEO20 · KARAOKE DAY · " />
            <span>♪</span>
          </div>

          <motion.span className="hero__note hero__note--a" style={reduce ? undefined : { y: noteA }}><Note /></motion.span>
          <motion.span className="hero__note hero__note--b" style={reduce ? undefined : { y: noteB }}><Note double /></motion.span>
          <motion.span className="hero__note hero__note--c" style={reduce ? undefined : { y: noteC }}><Sparkle /></motion.span>
        </motion.div>

        <motion.div
          className="hero__scroll-cue"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={show ? { opacity: 1 } : undefined}
          transition={{ delay: 1.3 }}
        >
          <span>Scroll</span><span className="hero__scroll-arrow">↓</span>
        </motion.div>
      </div>
    </section>
  );
}
