import { Link } from 'react-router';
import { Camera } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';

export function PhotoboothCta() {
  return (
    <section className="pbcta" aria-labelledby="pbcta-title">
      <div className="pbcta__card">
        <div className="pbcta__strip" aria-hidden="true">
          <i /><i /><i /><i />
        </div>
        <div className="pbcta__copy">
          <p className="pbcta__kicker">Fitur baru</p>
          <h2 id="pbcta-title" className="pbcta__title">PHOTOBOOTH</h2>
          <p>Foto 4 gaya otomatis dengan timer 3 detik, pilih template NEO20, terus download. Bisa dipakai siapa aja.</p>
          <Link to={ROUTES.PHOTOBOOTH} className="pill pill--pink"><Camera size={18} /> Coba sekarang</Link>
        </div>
      </div>
    </section>
  );
}
