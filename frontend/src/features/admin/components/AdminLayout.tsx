import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { LayoutDashboard, Users, ScanQrCode, Send, Menu, X, ExternalLink } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { EVENT } from '../../../constants/event';
import { cn } from '../../../lib/cn';
import { LogoBadge } from '../../../components/illustrations';
import { supabase } from '../../../lib/supabase';
import { useAdminStore } from '../store/useAdminStore';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', to: ROUTES.ADMIN, end: true },
  { icon: Users, label: 'Daftar Tamu', to: ROUTES.ADMIN_GUESTS, end: false },
  { icon: Send, label: 'Link Undangan', to: ROUTES.ADMIN_INVITE, end: false },
  { icon: ScanQrCode, label: 'Scanner Pintu', to: ROUTES.ADMIN_SCANNER, end: false },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const connect = useAdminStore((s) => s.connect);
  const syncError = useAdminStore((s) => s.error);

  // Open access: no login. The live guest list starts as soon as the page opens.
  useEffect(() => connect(), [connect]);

  // Scanner: full screen, no sidebar. A small button brings the admin back to the dashboard.
  const { pathname } = useLocation();
  if (pathname === ROUTES.ADMIN_SCANNER) {
    return (
      <div className="min-h-svh bg-paper">
        <Link
          to={ROUTES.ADMIN}
          className="fixed right-3 top-3 z-50 rounded-full border-2 border-ink bg-white/90 px-3 py-1.5 text-xs font-bold text-ink backdrop-blur"
        >
          ← Dashboard
        </Link>
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-paper text-ink lg:grid lg:grid-cols-[250px_1fr]">
      {open && <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col bg-ink text-paper transition-transform duration-300 lg:sticky lg:top-0 lg:h-svh lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 px-5 py-5">
          <LogoBadge className="w-12" alt="NEO20" />
          <span className="font-display text-2xl leading-none">NEO20</span>
          <span className="rounded-full bg-sun px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-ink">admin</span>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Admin">
          {navItems.map(({ icon: Icon, label, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive ? 'bg-sun text-ink' : 'text-paper/75 hover:bg-white/10 hover:text-paper',
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="m-3 rounded-2xl border border-white/15 p-4 text-xs leading-relaxed text-paper/70">
          <p className="font-display text-base text-paper">{EVENT.title}</p>
          <p>{EVENT.venue.name}</p>
          <Link to={ROUTES.HOME} className="mt-2 inline-flex items-center gap-1 font-semibold text-sun hover:underline">
            Lihat situs <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b-2 border-ink bg-paper/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Buka menu" className="-ml-1 p-1">
            <Menu className="h-6 w-6" />
          </button>
          <LogoBadge className="w-9" alt="" />
          <span className="font-display text-xl">NEO20 admin</span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-10">
          {supabase && syncError && (
            <p role="alert" className="mb-6 rounded-2xl border-2 border-ink bg-sun p-4 text-sm font-semibold">
              Daftar tamu belum bisa dimuat dari server: {syncError}
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
