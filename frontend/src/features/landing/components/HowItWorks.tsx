import { useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { QrCode, ScanLine, PenLine } from 'lucide-react';
import { EVENT } from '../../../constants/event';
import { Microphone } from '../../../components/illustrations';

const STEPS: { word: string; text: string; card: string; icon: ReactNode }[] = [
  { word: 'DAFTAR', text: 'Isi nama dan nomor WhatsApp. Satu menit, beres.', card: 'Form', icon: <PenLine /> },
  { word: 'TIKET', text: 'QR unik langsung keluar. Simpan gambarnya atau screenshot.', card: 'E-ticket', icon: <QrCode /> },
  { word: 'SCAN', text: `Tunjukkan QR di pintu ${EVENT.venue.name}. Langsung masuk.`, card: 'Pintu', icon: <ScanLine /> },
  { word: 'NYANYI', text: `Rebut micnya. Sampai ${EVENT.endTime}, nggak ada yang pulang duluan.`, card: 'Mic on', icon: <Microphone className="step__mini-mic" /> },
];

function Step({ i, step, p, reduce }: { i: number; step: (typeof STEPS)[number]; p: MotionValue<number>; reduce: boolean }) {
  // Karaoke-style lyric fill: the word lights up as the bouncing ball reaches it.
  const n = STEPS.length - 1;
  const fill = useTransform(p, [(i - 0.55) / n, (i + 0.1) / n], ['0%', '100%']);
  const cardTurn = useTransform(p, [(i - 1) / n, (i + 1) / n], [18, -8]);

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

/** Pinned section that scrolls sideways, with a karaoke bouncing ball over the words. */
export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.3 });

  const x = useTransform(p, [0, 1], ['0%', `-${(100 * (STEPS.length - 1)) / STEPS.length}%`]);
  const ballY = useTransform(p, (v) => -Math.abs(Math.sin(v * Math.PI * (STEPS.length - 1) * 2)) * 110);
  const ballSquash = useTransform(p, (v) => 1 - (1 - Math.abs(Math.sin(v * Math.PI * (STEPS.length - 1) * 2))) * 0.25);

  return (
    <section ref={ref} id="cara" className={reduce ? 'how how--static' : 'how'} aria-labelledby="how-title">
      <div className="how__window">
        <h2 id="how-title" className="how__title">Cara ikut <em>— empat langkah</em></h2>
        {!reduce && (
          <motion.span className="how__ball" aria-hidden="true" style={{ y: ballY, scaleY: ballSquash }} />
        )}
        <motion.div className="how__track" style={reduce ? undefined : { x }}>
          {STEPS.map((s, i) => <Step key={s.word} i={i} step={s} p={p} reduce={reduce} />)}
        </motion.div>
        {!reduce && (
          <div className="how__progress" aria-hidden="true">
            <motion.span style={{ scaleX: p }} />
          </div>
        )}
      </div>
    </section>
  );
}
