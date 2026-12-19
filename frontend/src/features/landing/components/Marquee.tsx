import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { EVENT, EVENT_TIME } from '../../../constants/event';

function Track({ words, reverse }: { words: string[]; reverse?: boolean }) {
  const line = words.map((w, i) => (
    <span key={i} className="ribbon__item">
      {w}<span className="ribbon__star" aria-hidden="true">✦</span>
    </span>
  ));
  return (
    <div className={reverse ? 'ribbon__track ribbon__track--reverse' : 'ribbon__track'}>
      <div className="ribbon__run">{line}</div>
      <div className="ribbon__run" aria-hidden="true">{line}</div>
    </div>
  );
}

/** Two ribbons crossing like stage tape. They loop on their own and get nudged by the scroll. */
export function Marquee() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const xA = useTransform(p, [0, 1], ['6%', '-12%']);
  const xB = useTransform(p, [0, 1], ['-12%', '6%']);

  return (
    <div ref={ref} className="ribbons" aria-hidden="true">
      <motion.div className="ribbon ribbon--sun" style={reduce ? undefined : { x: xA }}>
        <Track words={['SING LOUD', EVENT.short, EVENT_TIME, 'INUL VISTA', 'DJAKARTA THEATER', 'NO SKIP']} />
      </motion.div>
      <motion.div className="ribbon ribbon--pink" style={reduce ? undefined : { x: xB }}>
        <Track reverse words={['REBUT MICNYA', 'MAKAN SIANG', 'DUET MAUT', 'NADA TINGGI', 'PERUT KENYANG', 'ENCORE']} />
      </motion.div>
    </div>
  );
}
