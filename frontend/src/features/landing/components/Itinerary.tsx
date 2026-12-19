import { motion, useReducedMotion } from 'framer-motion';
import { Gift } from 'lucide-react';
import { EVENT, ITINERARY } from '../../../constants/event';

const ease = [0.16, 1, 0.3, 1] as const;

/** Run of show: a vertical timeline, one card per block of the day. */
export function Itinerary() {
  const reduce = useReducedMotion();
  return (
    <section id="rundown" className="iti" aria-labelledby="iti-title">
      <div className="iti__inner">
        <p className="iti__kicker">Rundown</p>
        <h2 id="iti-title" className="iti__title">Hari itu<br /><em>ngapain aja?</em></h2>

        <ol className="iti__list">
          {ITINERARY.map((it, i) => (
            <motion.li
              key={it.from}
              className={`iti__item iti__item--${it.kind}`}
              initial={reduce ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease, delay: 0.04 }}
            >
              <span className="iti__time">
                <b>{it.from}</b>
                <i aria-hidden="true">–</i>
                <span>{it.to}</span>
              </span>
              <span className="iti__dot" aria-hidden="true">{i + 1}</span>
              <div className="iti__card">
                <h3>{it.title}</h3>
                {it.note && <p>{it.note}</p>}
              </div>
            </motion.li>
          ))}
        </ol>

        <p className="iti__gift">
          <Gift aria-hidden="true" size={22} />
          <span><b>Jangan lupa kadonya!</b> {EVENT.gift.short}.</span>
        </p>
        <p className="iti__tz">Semua jam dalam {EVENT.timezone}.</p>
      </div>
    </section>
  );
}
