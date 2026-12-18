import { useState } from 'react';
import { Link } from 'react-router';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ROUTES } from '../../../constants/routes';
import { scrollToTarget } from '../../../lib/smoothScroll';
import { LogoBadge } from '../../../components/illustrations';

const LINKS = [
  { label: 'Info', href: '#info' },
  { label: 'Cara', href: '#cara' },
  { label: 'Countdown', href: '#hitung' },
  { label: 'Dress code', href: '#dresscode' },
  { label: 'Lokasi', href: '#lokasi' },
];

/** Hides while scrolling down, comes back on the way up. */
export function SiteHeader() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160);
  });

  return (
    <motion.header
      className="site-header"
      animate={{ y: hidden ? '-130%' : '0%' }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <a
        href="#top"
        className="site-header__brand"
        onClick={(e) => { e.preventDefault(); scrollToTarget('#top'); }}
      >
        <LogoBadge className="site-header__logo" alt="NEO20, kembali ke atas" />
      </a>
      <nav className="site-header__nav" aria-label="Navigasi">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={(e) => { e.preventDefault(); scrollToTarget(l.href); }}>
            {l.label}
          </a>
        ))}
        <Link to={ROUTES.PHOTOBOOTH}>Photobooth</Link>
      </nav>
      <Link to={ROUTES.REGISTER} className="pill pill--pink site-header__cta">
        Daftar <span aria-hidden="true">→</span>
      </Link>
    </motion.header>
  );
}
