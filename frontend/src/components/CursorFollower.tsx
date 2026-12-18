import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

/** A soft pink dot that trails the mouse and swells over anything clickable. Mouse only. */
export function CursorFollower() {
  const reduce = useReducedMotion();
  const [enabled] = useState(() => typeof window !== 'undefined' && matchMedia('(pointer: fine)').matches);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });

  useEffect(() => {
    if (!enabled || reduce) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      setActive(!!(e.target as Element | null)?.closest?.('a, button, input, [role="button"]'));
    };
    const leave = () => setVisible(false);
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [enabled, reduce, x, y]);

  if (!enabled || reduce) return null;

  return (
    <motion.div
      className="cursor"
      aria-hidden="true"
      style={{ x: sx, y: sy }}
      animate={{ scale: active ? 2.6 : 1, opacity: visible ? 1 : 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    >
      <span>{active ? '♪' : ''}</span>
    </motion.div>
  );
}
