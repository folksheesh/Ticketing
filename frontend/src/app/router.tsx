import { createBrowserRouter, Link } from 'react-router';
import { ROUTES } from '../constants/routes';
import { LandingPage } from '../features/landing/LandingPage';

function NotFound() {
  return (
    <div className="grid min-h-svh place-items-center bg-violet p-6 text-center text-paper">
      <div>
        <p className="font-display text-[clamp(6rem,30vw,16rem)] leading-none">404</p>
        <p className="mb-6 font-serif text-2xl italic">Lagu ini nggak ada di playlist.</p>
        <Link to={ROUTES.HOME} className="pill">Balik ke beranda</Link>
      </div>
    </div>
  );
}

// Guests only ever load the landing page and the form; the admin pages
// (and the heavy QR-scanner library) are fetched on demand.
const admin = () => import('../features/admin');

export const router = createBrowserRouter([
  { path: ROUTES.HOME, element: <LandingPage /> },
  {
    path: ROUTES.REGISTER,
    lazy: async () => ({ Component: (await import('../features/registration/RegistrationPage')).RegistrationPage }),
  },
  {
    path: ROUTES.PHOTOBOOTH,
    lazy: async () => ({ Component: (await import('../features/photobooth/PhotoboothPage')).PhotoboothPage }),
  },
  {
    path: ROUTES.ADMIN,
    lazy: async () => ({ Component: (await admin()).AdminLayout }),
    children: [
      { index: true, lazy: async () => ({ Component: (await admin()).DashboardTab }) },
      { path: ROUTES.ADMIN_GUESTS, lazy: async () => ({ Component: (await admin()).GuestListTab }) },
      { path: ROUTES.ADMIN_INVITE, lazy: async () => ({ Component: (await admin()).InviteTab }) },
      { path: ROUTES.ADMIN_SCANNER, lazy: async () => ({ Component: (await admin()).ScannerTab }) },
    ],
  },
  { path: '*', element: <NotFound /> },
]);
