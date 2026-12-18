import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Note, Sparkle } from './illustrations';

const COLORS = ['var(--pink)', 'var(--sun)', 'var(--mint)', 'var(--violet)', 'var(--paper)'];

/** A one-shot burst of music notes and sparkles from the centre of its parent. */
export function Confetti({ count = 26, spread = 220, delay = 0 }: { count?: number; spread?: number; delay?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
        const dist = spread * (0.7 + Math.random());
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - spread * 0.35,
          rotate: Math.random() * 540 - 270,
          size: 16 + Math.random() * 24,
          color: COLORS[i % COLORS.length],
          kind: i % 3,
          delay: Math.random() * 0.15,
        };
      }),
    [count, spread],
  );

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="confetti__bit"
          style={{ width: p.size, color: p.color }}
          initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
          animate={{ x: p.x, y: [0, p.y, p.y + spread * 1.2], scale: [0, 1, 1], rotate: p.rotate, opacity: [1, 1, 0] }}
          transition={{ duration: 1.9, ease: 'easeOut', delay: delay + p.delay, times: [0, 0.4, 1] }}
        >
          {p.kind === 0 ? <Note /> : p.kind === 1 ? <Sparkle /> : <Note double />}
        </motion.span>
      ))}
    </div>
  );
}
