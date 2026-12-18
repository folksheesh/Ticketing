import Lenis, { type VirtualScrollData } from 'lenis';
import { useEffect, type RefObject } from 'react';

let instance: Lenis | null = null;

/** A pinned section registers where it wants the page to come to rest. */
interface StopSet { el: HTMLElement; fractions: number[] }
const registry = new Set<StopSet>();
let stops: number[] = [];
let zones: Array<{ from: number; to: number }> = [];

/** Wheel speed inside a pinned section: slow enough that each step is seen. */
const SLOW_WHEEL = 0.55;
/** How long the wheel must be quiet before the page settles onto a stop. */
const SETTLE_MS = 130;
/** A stop this close ahead (in viewports) pulls the page in once scrolling pauses. */
const SETTLE_REACH = 0.3;

/** A pinned section scrolls for its own height minus one viewport. */
function geometry(el: HTMLElement) {
  const top = el.getBoundingClientRect().top + window.scrollY;
  return { top, range: Math.max(0, el.offsetHeight - window.innerHeight) };
}

function refreshStops() {
  zones = [];
  stops = [];
  registry.forEach(({ el, fractions }) => {
    const { top, range } = geometry(el);
    zones.push({ from: top - 24, to: top + range + 24 });
    fractions.forEach((f) => stops.push(Math.round(top + f * range)));
  });
}

/**
 * Lenis copies `wheelMultiplier` into its wheel handler when it is created, so changing the
 * public option later does nothing. The handler's own copy is the one that counts. It is not
 * public API: if a future Lenis moves it, the guard makes this a no-op (no slowdown, no crash).
 */
function wheelOptions(lenis: Lenis) {
  return (lenis as unknown as { virtualScroll?: { options?: { wheelMultiplier?: number } } }).virtualScroll?.options;
}

function slowInsideSections(lenis: Lenis) {
  const options = wheelOptions(lenis);
  if (!options) return;
  const inside = zones.some((z) => lenis.scroll >= z.from && lenis.scroll <= z.to);
  options.wheelMultiplier = inside ? SLOW_WHEEL : 1;
}

let idleTimer = 0;

/**
 * Once the wheel goes quiet, ease onto a stop that lies ahead in the direction of travel.
 * Only forward: a stop you are leaving never pulls you back, so scrolling notch by notch
 * is never trapped. Touch scrolling stays native and is left alone.
 */
function onVirtualScroll({ deltaY, event }: VirtualScrollData) {
  if (event.type === 'touchmove') return;
  window.clearTimeout(idleTimer);
  const dir = Math.sign(deltaY);
  if (!dir) return;
  idleTimer = window.setTimeout(() => {
    const lenis = instance;
    if (!lenis) return;
    const at = lenis.targetScroll;
    const reach = window.innerHeight * SETTLE_REACH;
    const ahead = stops
      .filter((s) => (s - at) * dir > 2 && Math.abs(s - at) <= reach)
      .sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0];
    if (ahead !== undefined) {
      lenis.scrollTo(ahead, { duration: 0.9, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    }
  }, SETTLE_MS);
}

/**
 * Inertia scrolling (Lenis) for the landing page. Off when the user prefers reduced motion.
 * Pinned sections add rest points (the page eases onto the next one when you pause near it)
 * and a slower wheel, so each step has a moment to land. Touch scrolling stays native; the
 * sections still hold still at each step on their own.
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, wheelMultiplier: 1 });
    lenis.on('scroll', slowInsideSections);
    lenis.on('virtual-scroll', onVirtualScroll);
    instance = lenis;
    refreshStops();
    return () => {
      window.clearTimeout(idleTimer);
      lenis.destroy();
      instance = null;
    };
  }, [enabled]);
}

/**
 * Where a pinned section should rest, as fractions (0..1) of its pinned scroll distance.
 * Pass a module-level constant so the effect does not re-run on every render.
 */
export function useScrollStops(ref: RefObject<HTMLElement | null>, fractions: number[]) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const entry: StopSet = { el, fractions };
    registry.add(entry);

    // Touch screens scroll natively, so the page cannot be eased onto a stop from script.
    // Invisible snap anchors let the browser's own (proximity) scroll snapping do it instead.
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const anchors: HTMLElement[] = [];
    if (coarse) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      fractions.forEach(() => {
        const a = document.createElement('span');
        a.setAttribute('aria-hidden', 'true');
        a.className = 'snap-anchor';
        el.appendChild(a);
        anchors.push(a);
      });
    }
    const placeAnchors = () => {
      const { range } = geometry(el);
      anchors.forEach((a, i) => { a.style.top = `${Math.round(fractions[i] * range)}px`; });
    };
    const refresh = () => { refreshStops(); placeAnchors(); };

    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(el);
    const late = window.setTimeout(refresh, 800);
    window.addEventListener('load', refresh);
    return () => {
      registry.delete(entry);
      observer.disconnect();
      window.clearTimeout(late);
      window.removeEventListener('load', refresh);
      anchors.forEach((a) => a.remove());
      refreshStops();
    };
  }, [ref, fractions]);
}

/**
 * Smooth-scroll to a section. A section can set `data-landing="0.4"` to be entered
 * 40% into its pinned scroll, where its content is already on screen.
 */
export function scrollToTarget(target: string | HTMLElement) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const landing = Number(el.dataset.landing ?? 0);
  if (instance) {
    if (landing > 0) {
      const { top, range } = geometry(el);
      instance.scrollTo(Math.round(top + landing * range), { duration: 1.4 });
    } else {
      instance.scrollTo(el, { duration: 1.4 });
    }
    return;
  }
  el.scrollIntoView({ behavior: 'smooth' });
}

/** Nudge the page down by most of a screen (used by the "scroll down" cue). */
export function scrollDownOneScreen() {
  const delta = Math.round(window.innerHeight * 0.85);
  if (instance) instance.scrollTo(window.scrollY + delta, { duration: 1.2 });
  else window.scrollBy({ top: delta, behavior: 'smooth' });
}
