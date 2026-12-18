# NEO20 Gathering — Karaoke Day

Landing page, registration and door check-in for the NEO20 karaoke gathering
at Inul Vizta Thamrin, Sarinah (12.00–18.00 WIB, 40 invited guests).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

## Pages

| Path              | Who      | What                                                                 |
| ----------------- | -------- | -------------------------------------------------------------------- |
| `/`               | guests   | Animated landing page: what, when, where, how to join                |
| `/register`       | guests   | Name + WhatsApp (+ optional email) → e-ticket with QR, saved as PNG |
| `/admin`          | door team | Seats filled, who is inside, recent activity                        |
| `/admin/guests`   | door team | Guest list, search, manual check-in, CSV export                     |
| `/admin/scanner`  | door team | Camera QR scanner with beep/vibrate, manual search fallback         |

## Event details

Everything the site says about the event is in `src/constants/event.ts`.
**Set `date` (as `'YYYY-MM-DD'`) once it is confirmed**: the date then appears on
the site and the ticket, and a countdown shows up at the bottom of the landing page.

## How check-in works without a server

There is no backend yet. Each browser keeps its own data in `localStorage`.

- A guest's ticket is stored on their own phone, so reopening `/register` shows it again.
- The QR code carries the guest's ticket ID and name, so the door scanner can admit
  someone who registered on a different phone. The first scan records them; a second
  scan of the same QR shows "Sudah masuk".
- **Use one phone at the door for the whole event.** Two scanners do not share data,
  so the same ticket could get in once per phone.
- The admin pages are not password-protected. Do not share the `/admin` link.
- The 40-seat limit is shown but not enforced, because no single place sees every registration.

The QR checksum only catches damaged or casually edited codes; it is not a security
measure. If any of the above matters, the next step is a small shared backend
(for example a Vercel function with a key-value store) behind `useAdminStore`.
