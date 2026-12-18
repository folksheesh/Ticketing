import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronsDown } from 'lucide-react';
import { scrollDownOneScreen } from '../../../lib/smoothScroll';

const IDLE_MS = 1300;

/**
 * "Scroll ke bawah" hint. It waits until the visitor has stopped scrolling for a moment,
 * so it shows up in every section, and hides again as soon as they move or reach the end.
 */
export function ScrollCue({ enabled }: { enabled: boolean }) {
  const [show, setShow] = useState(false);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  useEffect(() => {
    if (!enabled) { setShow(false); return; }
    let timer = 0;
    const atEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 160;
    const arm = (delay = IDLE_MS) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setShow(!atEnd()), delay);
    };
    const onScroll = () => { setShow(false); arm(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => arm());
    arm(2200); // first nudge a bit after the page opens
    return () => { window.clearTimeout(timer); window.removeEventListener('scroll', onScroll); };
  }, [enabled]);

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          className="scrollcue"
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.95 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => { setShow(false); scrollDownOneScreen(); }}
          aria-label="Scroll ke bawah untuk lanjut"
        >
          {!touch && <span className="scrollcue__mouse" aria-hidden="true"><i /></span>}
          <span className="scrollcue__text">{touch ? 'Geser ke bawah' : 'Scroll ke bawah'}</span>
          <ChevronsDown className="scrollcue__arrow" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
