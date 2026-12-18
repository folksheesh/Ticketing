import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Undo2, X, AlertTriangle, XCircle } from 'lucide-react';
import type { Guest } from '../../../types/guest';
import { Confetti } from '../../../components/Confetti';
import { LogoBadge, Note, Sparkle, Vinyl } from '../../../components/illustrations';

/**
 * Full-screen stage the door scanner raises after every scan. It is turned
 * toward the guest as much as the admin, so the name is huge.
 *
 *  ready    → name + "Konfirmasi hadir" (admin decides)
 *  welcomed → celebration, then back to scanning on its own
 *  already  → this ticket was used, with the time
 *  error    → unreadable / unknown ticket
 */
export type StageState =
  | { phase: 'ready'; guest: Guest; isNew: boolean }
  | { phase: 'welcomed'; guest: Guest }
  | { phase: 'already'; guest: Guest }
  | { phase: 'error'; message: string };

export const WELCOME_MS = 9000;
export const NOTICE_MS = 3400;

const ease = [0.16, 1, 0.3, 1] as const;

function timeOf(iso?: string) {
  return iso ? new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
}

/** The name, letter by letter, words kept whole so it wraps cleanly. */
function SungName({ name, delay = 0 }: { name: string; delay?: number }) {
  let n = 0;
  return (
    <span className="stage__name" aria-label={name}>
      {name.split(' ').map((word, wi) => (
        <span key={wi} className="stage__word" aria-hidden="true">
          {[...word].map((ch, ci) => {
            const i = n++;
            return (
              <motion.span
                key={ci}
                className="stage__letter"
                initial={{ y: '115%', rotate: 10, opacity: 0 }}
                animate={{ y: '0%', rotate: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease, delay: delay + i * 0.035 }}
              >
                {ch}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/** A thin bar that empties until the stage closes on its own. */
function Countdown({ ms }: { ms: number }) {
  return (
    <motion.span
      className="stage__timer"
      initial={{ scaleX: 1 }}
      animate={{ scaleX: 0 }}
      transition={{ duration: ms / 1000, ease: 'linear' }}
    />
  );
}

export function WelcomeStage({
  state,
  onConfirm,
  onCancel,
  onUndo,
  onClose,
}: {
  state: StageState | null;
  onConfirm: () => void;
  onCancel: () => void;
  onUndo: (id: string) => void;
  onClose: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const phase = state?.phase;

  // Keyboard: Enter confirms, Escape backs out. Focus the main action.
  useEffect(() => {
    if (!phase) return;
    (phase === 'ready' ? confirmRef : closeRef).current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); if (phase === 'ready') onCancel(); else onClose(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, onCancel, onClose]);

  // Portalled to <body> so no transformed ancestor can trap the fixed overlay.
  return createPortal(
    <AnimatePresence>
      {state && (
        <motion.div
          key="stage"
          className={`stage stage--${state.phase}`}
          role="dialog"
          aria-modal="true"
          aria-label="Hasil scan tiket"
          initial={{ clipPath: 'circle(0% at 50% 50%)' }}
          animate={{ clipPath: 'circle(150% at 50% 50%)' }}
          exit={{ clipPath: 'circle(0% at 50% 50%)', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } }}
          transition={{ duration: 0.75, ease }}
        >
          <div className="stage__rays" aria-hidden="true" />
          <div className="stage__grain" aria-hidden="true" />

          <AnimatePresence mode="wait">
            {state.phase === 'ready' && (
              <motion.div key={'ready' + state.guest.id} className="stage__inner" exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}>
                <motion.div className="stage__vinyl" aria-hidden="true" initial={{ scale: 0.4, rotate: -160, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ duration: 1, ease }}>
                  <Vinyl className="spin-slow" />
                </motion.div>
                <motion.p className="stage__kicker" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15, duration: 0.5, ease }}>
                  Tiket terbaca · <span className="font-mono">{state.guest.id}</span>
                </motion.p>
                <h2 className="stage__title">
                  <motion.span className="stage__hello" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.6, ease }}>
                    Halo,
                  </motion.span>
                  <SungName name={state.guest.fullName} delay={0.3} />
                </h2>
                {state.isNew && (
                  <motion.p className="stage__note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
                    Daftar dari HP sendiri. Akan dicatat di perangkat ini.
                  </motion.p>
                )}
                <motion.div className="stage__actions" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.55, duration: 0.6, ease }}>
                  <button ref={confirmRef} className="stage__confirm" onClick={onConfirm}>
                    <span className="stage__confirm-ring" aria-hidden="true" />
                    <Check aria-hidden="true" strokeWidth={3} /> Konfirmasi hadir
                  </button>
                  <button className="stage__ghost" onClick={onCancel}>
                    <X aria-hidden="true" /> Bukan orangnya
                  </button>
                </motion.div>
              </motion.div>
            )}

            {state.phase === 'welcomed' && (
              <motion.div key={'welcome' + state.guest.id} className="stage__inner" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                <Confetti count={34} spread={320} />
                <Confetti count={18} spread={200} delay={0.35} />
                <motion.div
                  className="stage__logo"
                  initial={{ scale: 0, rotate: -200 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                >
                  <LogoBadge alt="NEO20" />
                </motion.div>
                <motion.p className="stage__kicker" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.5, ease }}>
                  Selamat datang di NEO20 Karaoke Day
                </motion.p>
                <h2 className="stage__title stage__title--welcome">
                  <SungName name={state.guest.fullName} delay={0.25} />
                </h2>
                <motion.div
                  className="stage__stamp"
                  initial={{ scale: 2.6, rotate: -28, opacity: 0 }}
                  animate={{ scale: 1, rotate: -8, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 18, delay: 0.55 }}
                >
                  <Check aria-hidden="true" strokeWidth={3.5} /> HADIR · {timeOf(state.guest.checkedInAt)}
                </motion.div>
                <motion.p className="stage__cheer" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.5 }}>
                  Selamat bernyanyi!
                </motion.p>
                <Note className="stage__float stage__float--a" aria-hidden="true" />
                <Sparkle className="stage__float stage__float--b" aria-hidden="true" />
                <Note double className="stage__float stage__float--c" aria-hidden="true" />
                <div className="stage__foot">
                  <button className="stage__ghost stage__ghost--small" onClick={() => onUndo(state.guest.id)}>
                    <Undo2 aria-hidden="true" /> Batalkan
                  </button>
                  <button ref={closeRef} className="stage__next" onClick={onClose}>Scan berikutnya →</button>
                </div>
                <Countdown ms={WELCOME_MS} />
              </motion.div>
            )}

            {state.phase === 'already' && (
              <motion.div key={'already' + state.guest.id} className="stage__inner" initial={{ x: 0 }} animate={{ x: [0, -18, 16, -10, 6, 0] }} transition={{ duration: 0.5, delay: 0.3 }}>
                <AlertTriangle className="stage__icon" aria-hidden="true" />
                <p className="stage__kicker">Tiket sudah dipakai</p>
                <h2 className="stage__title stage__title--small">{state.guest.fullName}</h2>
                <p className="stage__detail">
                  Sudah check-in jam <b>{timeOf(state.guest.checkedInAt)}</b>. Tidak perlu scan lagi.
                </p>
                <button ref={closeRef} className="stage__next" onClick={onClose}>Oke, lanjut scan</button>
                <Countdown ms={NOTICE_MS} />
              </motion.div>
            )}

            {state.phase === 'error' && (
              <motion.div key={'error' + state.message} className="stage__inner" initial={{ x: 0 }} animate={{ x: [0, -18, 16, -10, 6, 0] }} transition={{ duration: 0.5, delay: 0.3 }}>
                <XCircle className="stage__icon" aria-hidden="true" />
                <p className="stage__kicker">QR tidak dikenali</p>
                <h2 className="stage__title stage__title--small">Coba lagi</h2>
                <p className="stage__detail">{state.message}</p>
                <button ref={closeRef} className="stage__next" onClick={onClose}>Scan ulang</button>
                <Countdown ms={NOTICE_MS} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
