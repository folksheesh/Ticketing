import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift } from 'lucide-react';
import { EVENT } from '../../../constants/event';

/** The announcement shown right after registering: everyone brings one wrapped gift. */
export function GiftModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="giftmodal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-title"
            className="giftmodal__card"
            initial={{ y: 40, scale: 0.92, rotate: -2 }}
            animate={{ y: 0, scale: 1, rotate: 0 }}
            exit={{ y: 20, scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="giftmodal__icon" aria-hidden="true"><Gift size={34} /></span>
            <p className="giftmodal__kicker">Info penting</p>
            <h2 id="gift-title">Ada tuker kado!</h2>
            <p>Nanti ada sesi tuker kado. Biar semua kebagian, tiap peserta <b>wajib bawa 1 kado</b>.</p>
            <ul>
              <li>Harga <b>maksimal {EVENT.gift.maxPrice}</b></li>
              <li>Dibungkus <b>{EVENT.gift.wrap}</b></li>
              <li>Bawa pas hari H, ya</li>
            </ul>
            <button type="button" className="pill pill--pink" onClick={onClose} autoFocus>Siap, noted!</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Always-visible reminder card under the ticket. */
export function GiftCard() {
  return (
    <aside className="giftcard" aria-label="Aturan kado">
      <span className="giftcard__icon" aria-hidden="true"><Gift size={26} /></span>
      <div>
        <p className="giftcard__title">Wajib bawa 1 kado</p>
        <p>Maksimal <b>{EVENT.gift.maxPrice}</b>, dibungkus <b>{EVENT.gift.wrap}</b>. Dipakai buat sesi tuker kado.</p>
      </div>
    </aside>
  );
}
