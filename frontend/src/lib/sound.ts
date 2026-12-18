/*
 * Tiny synthesised cues for the door scanner, so the admin hears the result
 * without looking. No audio files. Fails silently where audio is unavailable.
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, length: number, type: OscillatorType = 'triangle', volume = 0.16) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

/** A ticket was recognised: two rising notes. */
export function playFound() {
  navigator.vibrate?.(60);
  tone(659, 0, 0.18);
  tone(988, 0.11, 0.3);
}

/** Attendance confirmed: a short major arpeggio. */
export function playWelcome() {
  navigator.vibrate?.([40, 40, 120]);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, i === 3 ? 0.6 : 0.22));
}

/** Already inside, or not a valid ticket: a low double buzz. */
export function playError() {
  navigator.vibrate?.([80, 60, 80]);
  tone(196, 0, 0.16, 'square', 0.08);
  tone(165, 0.2, 0.22, 'square', 0.08);
}
