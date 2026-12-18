import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router';
import { ArrowLeft, Clock3, MapPin, CalendarDays } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { CircleText, LogoBadge, Note, Sparkle, Vinyl } from '../../../components/illustrations';
import { useRegistrationStore } from '../store/useRegistrationStore';
import { RegisterForm } from './RegisterForm';
import { TicketView } from './TicketView';

const ease = [0.16, 1, 0.3, 1] as const;

export function RegistrationLayout() {
  const ticket = useRegistrationStore((s) => s.ticket);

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
            <li><MapPin aria-hidden="true" /> {EVENT.venue.name}, {EVENT.venue.building}</li>
          </ul>
        </div>
      </aside>

      <main className="reg__main">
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
