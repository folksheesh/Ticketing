// Invitation link: /undangan?to=Budi&from=Panitia
// Chat apps read the link preview from raw HTML (they never run the site's JavaScript),
// so this tiny function answers with per-invite meta tags, then sends real visitors to the site.
// Keep the event facts below in step with src/constants/event.ts.
const EVENT = {
  name: 'NEO20 Gathering',
  title: 'Karaoke Day',
  when: 'Selasa, 22 Desember 2026 · 12.00–17.00 WIB',
  where: 'Inul Vista, Menara Cakrawala Lt.4 (Djakarta Theater)',
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clean = (v, max) => String(Array.isArray(v) ? v[0] : v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export default function handler(req, res) {
  const to = clean(req.query.to, 40);
  const from = clean(req.query.from, 40);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `https://${host}`;

  const title = to
    ? `${to}, kamu diundang ke ${EVENT.name} · ${EVENT.title}`
    : `Kamu diundang ke ${EVENT.name} · ${EVENT.title}`;
  const desc = `${from ? `Dari ${from}. ` : ''}${EVENT.when}. ${EVENT.where}. Wajib bawa 1 kado maks. Rp50.000 (bungkus sampul coklat). Daftar & ambil tiketmu!`;
  const image = `${origin}/og-invite.png`;
  const url = `${origin}/undangan${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`;
  const dest = '/';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${esc(EVENT.name)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:image" content="${esc(image)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(desc)}" />
<meta name="twitter:image" content="${esc(image)}" />
<meta http-equiv="refresh" content="0; url=${dest}" />
</head>
<body style="font-family:system-ui;background:#5b2bf0;color:#fff4e2;display:grid;place-items:center;min-height:100vh;margin:0">
<p>Membuka undangan… <a style="color:#f5c542" href="${dest}">Klik di sini</a> kalau tidak berpindah.</p>
<script>location.replace(${JSON.stringify(dest)});</script>
</body>
</html>`);
}
