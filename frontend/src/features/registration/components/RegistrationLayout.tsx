import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router';
import { ArrowLeft, Clock3, MapPin, CalendarDays } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { CircleText, LogoBadge, Note, Sparkle, Vinyl } from '../../../components/illustrations';
import { supabase } from '../../../lib/supabase';
import { useRegistrationStore } from '../store/useRegistrationStore';
import { RegisterForm } from './RegisterForm';
import { TicketView } from './TicketView';

const ease = [0.16, 1, 0.3, 1] as const;

export function RegistrationLayout() {
  const ticket = useRegistrationStore((s) => s.ticket);
  const resetTicket = useRegistrationStore((s) => s.reset);
  const [wasReset, setWasReset] = useState(false);

  // If the organisers reset the guest list, the ticket saved on this phone is no longer valid:
  // clear it so the form comes back. Only a clear "no such ticket" answer clears it; errors keep it.
  const ticketId = ticket?.id;
  useEffect(() => {
    if (!supabase || !ticketId) return;
    const db = supabase;
    let live = true;
    const check = async () => {
      const { data, error } = await db.rpc('ticket_exists', { p_id: ticketId });
      if (live && !error && data === false) {
        sessionStorage.removeItem(`neo20-gift-seen-${ticketId}`);
        resetTicket();
        setWasReset(true);
      }
    };
    void check();
    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { live = false; document.removeEventListener('visibilitychange', onVisible); };
  }, [ticketId, resetTicket]);

  return (
    <div className="reg">
      <aside className="reg__side">
        <div className="reg__top">
          <Link to={ROUTES.HOME} className="reg__back">
            <ArrowLeft aria-hidden="true" size={18} /> Beranda
          </Link>
          <LogoBadge className="reg__logo" alt="NEO20" />
        </div>

        <div className="reg__side-art" aria-hidden="true">
          <motion.div
            className="reg__vinyl"
            initial={{ x: '-40%', rotate: -120, opacity: 0 }}
            animate={{ x: '0%', rotate: 0, opacity: 1 }}
            transition={{ duration: 1.2, ease }}
          >
            <Vinyl className="spin-slow" />
          </motion.div>
          <div className="reg__badge"><CircleText className="spin-slow-reverse" text="SEE YOU THERE · NEO20 · SING LOUD · " /></div>
          <Note className="reg__float reg__float--a" />
          <Sparkle className="reg__float reg__float--b" />
          <Note double className="reg__float reg__float--c" />
        </div>

        <div className="reg__side-copy">
          <motion.h1
            className="reg__title"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease, delay: 0.15 }}
          >
            Ayo <em>nyanyi bareng.</em>
          </motion.h1>
          <ul className="reg__facts">
            <li><Clock3 aria-hidden="true" /> {EVENT_TIME}</li>
            <li><CalendarDays aria-hidden="true" /> {formatEventDate()}</li>
            <li><MapPin aria-hidden="true" /> {EVENT.venue.name}, {EVENT.venue.area}</li>
          </ul>
        </div>
      </aside>

      <main className="reg__main">
        {wasReset && !ticket && (
          <p role="status" className="reg-form__alert" style={{ marginBottom: '1rem' }}>
            Pendaftaran sebelumnya sudah di-reset oleh panitia. Daftar ulang di bawah ya.
          </p>
        )}
        <AnimatePresence mode="wait">
          {ticket ? (
            <motion.div
              key="ticket"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <TicketView ticket={ticket} />
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40, scale: 0.96 }}
              transition={{ duration: 0.45, ease }}
            >
              <RegisterForm />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
