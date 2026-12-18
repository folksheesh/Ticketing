import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LogoBadge } from '../../../components/illustrations';

const COUNT = ['1', '2', '3', 'SING!'];
const STEP_MS = 340;

/** "1, 2, 3, SING!" count-in that lifts like a curtain. Plays once per browser session. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (index < COUNT.length - 1) {
      const t = setTimeout(() => setIndex((i) => i + 1), STEP_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setLeaving(true), STEP_MS * 1.6);
    return () => clearTimeout(t);
  }, [index]);

  const last = index === COUNT.length - 1;

  return (
    <motion.div
      className="intro"
      initial={{ clipPath: 'inset(0 0 0% 0)' }}
      animate={leaving ? { clipPath: 'inset(0 0 100% 0)' } : undefined}
      transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => leaving && onDone()}
      onClick={() => setLeaving(true)}
      role="presentation"
    >
      <motion.div
        className="intro__logo"
        initial={{ scale: 0, rotate: -90 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.05 }}
      >
        <LogoBadge alt="NEO20" />
      </motion.div>
      <div className="intro__count" aria-hidden="true">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={COUNT[index]}
            className={last ? 'intro__word intro__word--sing' : 'intro__word'}
            initial={{ y: '110%', rotate: 8 }}
            animate={{ y: '0%', rotate: last ? -4 : 0 }}
            exit={{ y: '-110%', rotate: -8 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {COUNT[index]}
          </motion.span>
        </AnimatePresence>
      </div>
      <p className="intro__meta">NEO20 · karaoke day · <em>tap untuk skip</em></p>
      <div className="intro__bar"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: (index + 1) / COUNT.length }} /></div>
    </motion.div>
  );
}
