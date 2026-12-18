import Lenis from 'lenis';
import { useEffect } from 'react';

let instance: Lenis | null = null;

/** Inertia scrolling (Lenis) for the landing page. Off when the user prefers reduced motion. */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, wheelMultiplier: 1 });
    instance = lenis;
    return () => {
      lenis.destroy();
      instance = null;
    };
  }, [enabled]);
}

export function scrollToTarget(target: string | HTMLElement) {
  if (instance) {
    instance.scrollTo(target, { duration: 1.4 });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior: 'smooth' });
}
