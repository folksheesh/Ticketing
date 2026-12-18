import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Download, Home, RotateCcw } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';
import { ROUTES } from '../../../constants/routes';
import { renderTicketPng, ticketQrDataUrl } from '../../../lib/ticket';
import type { Guest } from '../../../types/guest';
import { useRegistrationStore } from '../store/useRegistrationStore';
import { LogoBadge } from '../../../components/illustrations';
import { Confetti } from '../../../components/Confetti';

const ease = [0.16, 1, 0.3, 1] as const;
export function TicketView({ ticket }: { ticket: Guest }) {
  const reset = useRegistrationStore((s) => s.reset);
  const reduce = useReducedMotion();
  const [qr, setQr] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let live = true;
    ticketQrDataUrl(ticket).then((url) => { if (live) setQr(url); });
    return () => { live = false; };
  }, [ticket]);

  const save = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const blob = await renderTicketPng(ticket);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Tiket-NEO20-${ticket.fullName.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setSaveError('Gagal menyimpan gambar. Screenshot tiket di atas juga bisa dipakai.');
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    if (confirm('Daftar ulang dengan data lain? Tiket di perangkat ini akan diganti.')) reset();
  };

  return (
    <div className="ticket-view">
      <motion.p
        className="ticket-view__kicker"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        Kamu terdaftar ✦
      </motion.p>
      <motion.h2
        className="ticket-view__title"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease, delay: 0.05 }}
      >
        Sampai ketemu, <em>{ticket.fullName.split(' ')[0]}.</em>
      </motion.h2>

      <div className="ticket-stage">
        {!reduce && <Confetti spread={220} delay={0.55} />}
        <div className="ticket-slot" aria-hidden="true" />
        <div className="ticket-clip">
          <motion.article
            className="ticket"
            aria-label={`Tiket ${ticket.id} atas nama ${ticket.fullName}`}
            initial={reduce ? false : { y: '-104%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1], delay: 0.25 }}
          >
            <header className="ticket__head">
              <span className="ticket__admit">E-ticket · admit one</span>
              <span className="ticket__brand">{EVENT.short}</span>
              <span className="ticket__sub">karaoke day</span>
              <LogoBadge className="ticket__logo" alt="NEO20" />
            </header>
            <div className="ticket__body">
              <p className="ticket__label">Nama tamu</p>
              <p className="ticket__name">{ticket.fullName}</p>
              <dl className="ticket__grid">
                <div><dt>Waktu</dt><dd>{EVENT_TIME}</dd></div>
                <div><dt>Tanggal</dt><dd>{formatEventDate()}</dd></div>
                <div className="ticket__wide"><dt>Tempat</dt><dd>{EVENT.venue.name}, {EVENT.venue.building}</dd></div>
              </dl>
            </div>
            <div className="ticket__stub">
              <div className="ticket__qr">
                {qr ? <img src={qr} alt={`QR tiket ${ticket.id}`} width={180} height={180} /> : <span className="ticket__qr-wait" />}
              </div>
              <div className="ticket__stub-copy">
                <p className="ticket__label">Ticket ID</p>
                <p className="ticket__id">{ticket.id}</p>
                <p className="ticket__hint">Tunjukkan QR ini di pintu masuk.</p>
              </div>
            </div>
          </motion.article>
        </div>
      </div>

      <motion.div
        className="ticket-view__actions"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease, delay: reduce ? 0 : 1.2 }}
      >
        <button type="button" className="pill pill--pink" onClick={save} disabled={saving}>
          <Download aria-hidden="true" size={18} /> {saving ? 'Menyiapkan…' : 'Simpan tiket (PNG)'}
        </button>
        <a className="pill pill--paper" href={EVENT.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
          Lokasi <ArrowUpRight aria-hidden="true" size={18} />
        </a>
        <Link className="pill pill--paper" to={ROUTES.HOME}>
          <Home aria-hidden="true" size={18} /> Beranda
        </Link>
      </motion.div>
      {saveError && <p className="ticket-view__error" role="alert">{saveError}</p>}

      <p className="ticket-view__note">
        Tiket ini tersimpan di browser ini, jadi kamu bisa buka halaman ini lagi kapan saja.
        Simpan gambarnya juga, buat jaga-jaga.
      </p>
      <button type="button" className="ticket-view__restart" onClick={restart}>
        <RotateCcw aria-hidden="true" size={14} /> Bukan kamu? Daftar dengan data lain
      </button>
    </div>
  );
}
