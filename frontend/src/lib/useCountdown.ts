import { useEffect, useState } from 'react';

export interface CountdownState {
  /** before = counting down, live = event is on, over = it has ended */
  phase: 'before' | 'live' | 'over';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Ticks once a second. Returns `null` while no date is set. */
export function useCountdown(start: Date | null, end: Date | null): CountdownState | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!start) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [start]);
  if (!start) return null;

  const diff = Math.max(0, start.getTime() - now);
  const phase = diff > 0 ? 'before' : end && now >= end.getTime() ? 'over' : 'live';
  return {
    phase,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
}
