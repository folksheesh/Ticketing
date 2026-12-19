import { useMemo, useState } from 'react';
import { Check, Copy, Link2, MessageCircle, Send } from 'lucide-react';
import { EVENT, EVENT_TIME, formatEventDate } from '../../../constants/event';

const PROD_URL = 'https://frontend-ten-mu-36.vercel.app';

function defaultBase(): string {
  const o = window.location.origin;
  return /localhost|127\.0\.0\.1/.test(o) ? PROD_URL : o;
}

const DEFAULT_MESSAGE = `Halo {nama}!

Kamu diundang ke ${EVENT.name} · ${EVENT.title}
${formatEventDate()} · ${EVENT_TIME}
${EVENT.venue.name}, ${EVENT.venue.building}

${EVENT.gift.short}.

Daftar dan ambil tiketmu di sini:
{link}`;

function inviteLink(base: string, to: string, from: string): string {
  const q = new URLSearchParams();
  if (to) q.set('to', to);
  if (from) q.set('from', from);
  const s = q.toString();
  return `${base.replace(/\/+$/, '')}/undangan${s ? `?${s}` : ''}`;
}

function fillMessage(tpl: string, to: string, link: string): string {
  const hasName = tpl.includes('{nama}');
  let text = tpl.replaceAll('{nama}', to || 'teman');
  if (!hasName && !to) text = text.replace(/^Halo teman!?\n*/, '');
  return text.includes('{link}') ? text.replaceAll('{link}', link) : `${text}\n\n${link}`;
}

function CopyButton({ text, label, className = '' }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  };
  return (
    <button type="button" onClick={copy} className={`pill pill--paper ${className}`}>
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {done ? 'Tersalin' : label}
    </button>
  );
}

const waUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

export function InviteTab() {
  const [base, setBase] = useState(defaultBase);
  const [from, setFrom] = useState('Panitia NEO20');
  const [to, setTo] = useState('');
  const [tpl, setTpl] = useState(DEFAULT_MESSAGE);
  const [bulk, setBulk] = useState('');

  const link = useMemo(() => inviteLink(base, to.trim(), from.trim()), [base, to, from]);
  const message = useMemo(() => fillMessage(tpl, to.trim(), link), [tpl, to, link]);
  const names = useMemo(() => [...new Set(bulk.split('\n').map((n) => n.trim()).filter(Boolean))].slice(0, 200), [bulk]);

  const title = to.trim()
    ? `${to.trim()}, kamu diundang ke ${EVENT.name} · ${EVENT.title}`
    : `Kamu diundang ke ${EVENT.name} · ${EVENT.title}`;
  const desc = `${from.trim() ? `Dari ${from.trim()}. ` : ''}${formatEventDate()} · ${EVENT_TIME}. ${EVENT.venue.name}, ${EVENT.venue.area}. ${EVENT.gift.short}.`;
  const field = 'w-full rounded-xl border-2 border-ink bg-white px-3 py-2.5 text-sm font-medium outline-none focus:ring-4 focus:ring-sun';

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-5xl leading-none">Link undangan</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/60">
          Bikin link yang sudah berisi nama penerima, plus teks undangan siap kirim. Saat dibagikan ke WhatsApp atau medsos,
          link-nya tampil sebagai kartu preview lengkap dengan gambar dan info acara.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl border-2 border-ink bg-white p-5 shadow-hard-sm">
          <h2 className="font-display text-2xl">1 · Isi undangan</h2>
          <label className="block space-y-1 text-sm font-bold">
            Nama penerima <span className="font-medium text-ink/50">(boleh kosong)</span>
            <input className={field} value={to} onChange={(e) => setTo(e.target.value)} placeholder="mis. Budi" maxLength={40} />
          </label>
          <label className="block space-y-1 text-sm font-bold">
            Dari
            <input className={field} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="mis. Panitia NEO20" maxLength={40} />
          </label>
          <label className="block space-y-1 text-sm font-bold">
            Teks undangan
            <textarea className={`${field} min-h-56 font-mono text-[13px] leading-relaxed`} value={tpl} onChange={(e) => setTpl(e.target.value)} />
            <span className="block text-xs font-medium text-ink/50">
              <code>{'{nama}'}</code> diganti nama penerima, <code>{'{link}'}</code> diganti link undangan.
            </span>
          </label>
          <button type="button" className="text-xs font-bold underline" onClick={() => setTpl(DEFAULT_MESSAGE)}>Kembalikan teks bawaan</button>
          <label className="block space-y-1 text-sm font-bold">
            Alamat situs
            <input className={field} value={base} onChange={(e) => setBase(e.target.value)} />
            {/localhost|127\.0\.0\.1/.test(base) && (
              <span className="block text-xs font-semibold text-pink">Alamat lokal tidak bisa dibuka orang lain. Pakai alamat situs yang sudah online.</span>
            )}
          </label>
        </section>

        <section className="space-y-4 rounded-3xl border-2 border-ink bg-white p-5 shadow-hard-sm">
          <h2 className="font-display text-2xl">2 · Hasil</h2>

          <div>
            <p className="mb-1 text-sm font-bold">Link</p>
            <p className="break-all rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold"><Link2 className="mr-1 inline h-4 w-4" />{link}</p>
          </div>

          <div>
            <p className="mb-1 text-sm font-bold">Tampilan preview di chat</p>
            <div className="overflow-hidden rounded-2xl border-2 border-ink bg-[#e7f3e1]">
              <img src="/og-invite.png" alt="" className="block aspect-[1.91/1] w-full object-cover" />
              <div className="space-y-0.5 bg-white/80 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/50">{new URL(link).host}</p>
                <p className="text-sm font-bold leading-snug">{title}</p>
                <p className="line-clamp-3 text-xs text-ink/65">{desc}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-1 text-sm font-bold">Pesan</p>
            <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-xl border-2 border-ink bg-paper p-3 text-[13px] leading-relaxed">{message}</pre>
          </div>

          <div className="flex flex-wrap gap-2">
            <a className="pill pill--pink" href={waUrl(message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" /> Kirim lewat WhatsApp
            </a>
            <CopyButton text={message} label="Salin pesan" />
            <CopyButton text={link} label="Salin link" />
          </div>
        </section>
      </div>

      <section className="space-y-4 rounded-3xl border-2 border-ink bg-white p-5 shadow-hard-sm">
        <h2 className="font-display text-2xl">3 · Banyak penerima sekaligus</h2>
        <p className="text-sm text-ink/60">Tulis satu nama per baris. Setiap nama dapat link dan pesan sendiri, memakai teks dan pengirim di atas.</p>
        <textarea className={`${field} min-h-32`} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'Budi\nSiti\nAndi Wijaya'} />
        {names.length > 0 && (
          <ul className="divide-y-2 divide-ink/10 rounded-2xl border-2 border-ink">
            {names.map((n) => {
              const l = inviteLink(base, n, from.trim());
              const m = fillMessage(tpl, n, l);
              return (
                <li key={n} className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{n}</span>
                  <CopyButton text={m} label="Pesan" className="!px-3 !py-1.5 !text-xs" />
                  <CopyButton text={l} label="Link" className="!px-3 !py-1.5 !text-xs" />
                  <a className="pill pill--pink !px-3 !py-1.5 !text-xs" href={waUrl(m)} target="_blank" rel="noopener noreferrer">
                    <Send className="h-3.5 w-3.5" /> WA
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
