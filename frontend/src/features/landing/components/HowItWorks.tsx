import { useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { QrCode, ScanLine, PenLine, Utensils } from 'lucide-react';
import { EVENT } from '../../../constants/event';
import { Microphone } from '../../../components/illustrations';
import { useScrollStops } from '../../../lib/smoothScroll';

const STEPS: { word: string; text: string; card: string; icon: ReactNode }[] = [
  { word: 'DAFTAR', text: 'Isi nama dan nomor WhatsApp. Satu menit, beres.', card: 'Form', icon: <PenLine /> },
  { word: 'TIKET', text: 'QR unik langsung keluar. Simpan gambarnya atau screenshot.', card: 'E-ticket', icon: <QrCode /> },
  { word: 'SCAN', text: `Tunjukkan QR di pintu ${EVENT.venue.name}. Langsung masuk.`, card: 'Pintu', icon: <ScanLine /> },
  { word: 'NYANYI', text: 'Rebut micnya, pilih lagu andalanmu, dan nyanyi sepuasnya.', card: 'Mic on', icon: <Microphone className="step__mini-mic" /> },
  { word: 'MAKAN', text: `Jeda makan siang bareng, lalu lanjut nyanyi sampai ${EVENT.endTime}.`, card: 'Makan siang', icon: <Utensils /> },
];

const N = STEPS.length;
/** Share of each step-to-step stretch that is a hold: the track sits still on the step. */
const HOLD = 0.3;
/** The page comes to rest on each step. */
const STOPS = Array.from({ length: N }, (_, i) => i / (N - 1));

/** Progress (0..1) → step position (0..N-1): rests on whole numbers, glides in between. */
function holdCurve() {
  const input: number[] = [];
  const output: number[] = [];
  const unit = 1 / (N - 1);
  const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10); // smootherstep: gentle start and finish
  for (let i = 0; i < N; i++) {
    const a = Math.max(0, i * unit - (HOLD * unit) / 2);
    const b = Math.min(1, i * unit + (HOLD * unit) / 2);
    input.push(a, b);
    output.push(i, i);
    if (i < N - 1) {
      const from = b;
      const to = (i + 1) * unit - (HOLD * unit) / 2;
      for (let k = 1; k < 6; k++) {
        const t = k / 6;
        input.push(from + (to - from) * t);
        output.push(i + smooth(t));
      }
    }
  }
  return { input, output };
}
const CURVE = holdCurve();

function Step({ i, step, q, reduce }: { i: number; step: (typeof STEPS)[number]; q: MotionValue<number>; reduce: boolean }) {
  // Karaoke-style lyric fill: the word lights up as the bouncing ball reaches it.
  const fill = useTransform(q, [i - 0.6, i - 0.1], ['0%', '100%']);
  const cardTurn = useTransform(q, [i - 1, i + 1], [18, -8]);

  return (
    <article className="step" aria-labelledby={`step-${i}`}>
      <span className="step__num" aria-hidden="true">0{i + 1}</span>
      <motion.h3
        id={`step-${i}`}
        className="step__word"
        style={reduce ? undefined : ({ '--fill': fill } as unknown as CSSProperties)}
      >
        {step.word}.
      </motion.h3>
      <p className="step__text">{step.text}</p>
      <motion.div className="step__card" aria-hidden="true" style={reduce ? undefined : { rotate: cardTurn }}>
        <div className="step__card-art">{step.icon}</div>
        <b>{step.card}</b>
      </motion.div>
    </article>
  );
}

/** Pinned section that scrolls sideways, resting on each step, with a karaoke bouncing ball over the words. */
export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.3 });
  useScrollStops(ref, STOPS);

  // q is the step the track is on (0..N-1); it pauses on each whole number.
  const q = useTransform(p, CURVE.input, CURVE.output);
  const x = useTransform(q, [0, N - 1], ['0%', `-${(100 * (N - 1)) / N}%`]);
  const ballY = useTransform(q, (v) => -Math.abs(Math.sin(v * Math.PI * 2)) * 110);
  const ballSquash = useTransform(q, (v) => 1 - (1 - Math.abs(Math.sin(v * Math.PI * 2))) * 0.25);
  const bar = useTransform(q, [0, N - 1], [0, 1]);

  return (
    <section
      ref={ref}
      id="cara"
      className={reduce ? 'how how--static' : 'how'}
      style={{ '--n': N } as CSSProperties}
      aria-labelledby="how-title"
    >
      <div className="how__window">
        <h2 id="how-title" className="how__title">Cara ikut <em>— lima langkah</em></h2>
        {!reduce && (
          <motion.span className="how__ball" aria-hidden="true" style={{ y: ballY, scaleY: ballSquash }} />
        )}
        <motion.div className="how__track" style={reduce ? undefined : { x }}>
          {STEPS.map((s, i) => <Step key={s.word} i={i} step={s} q={q} reduce={reduce} />)}
        </motion.div>
        {!reduce && (
          <div className="how__progress" aria-hidden="true">
            <motion.span style={{ scaleX: bar }} />
          </div>
        )}
      </div>
    </section>
  );
}
