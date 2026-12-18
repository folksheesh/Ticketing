import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { useRegistrationStore } from '../store/useRegistrationStore';
import { useAdminStore } from '../../admin/store/useAdminStore';
import { generateTicketId } from '../../../lib/ticket';
import { friendlyError, fromRow, supabase, type GuestRow } from '../../../lib/supabase';
import type { Guest } from '../../../types/guest';

const schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Nama minimal 3 huruf.')
    .max(60, 'Nama kepanjangan, maksimal 60 huruf.'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => /^(0|62)8\d{7,12}$/.test(v), 'Nomor WhatsApp-nya belum valid. Contoh: 0812 3456 7890.'),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Format email belum valid.')
    .optional(),
});

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

const ease = [0.16, 1, 0.3, 1] as const;

function Field({
  id, label, hint, error, children, index,
}: { id: string; label: string; hint?: string; error?: string; children: ReactNode; index: number }) {
  return (
    <motion.div
      className={error ? 'field field--error' : 'field'}
      initial={{ opacity: 0, y: 24 }}
      animate={error ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] } : { opacity: 1, y: 0, x: 0 }}
      transition={{ duration: error ? 0.4 : 0.6, ease, delay: error ? 0 : 0.15 + index * 0.08 }}
    >
      <label htmlFor={id} className="field__label">
        <span className="field__num">0{index + 1}</span> {label}
        {hint && <span className="field__hint">{hint}</span>}
      </label>
      {children}
      <span className="field__line" aria-hidden="true" />
      <p className="field__error" id={`${id}-error`} role={error ? 'alert' : undefined}>{error ?? ''}</p>
    </motion.div>
  );
}

export function RegisterForm() {
  const setTicket = useRegistrationStore((s) => s.setTicket);
  const upsertGuest = useAdminStore((s) => s.upsertGuest);
  const [printing, setPrinting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', phone: '', email: '' },
  });

  const onSubmit = async (data: FormOut) => {
    setPrinting(true);
    setSubmitError('');
    const fullName = data.fullName.replace(/\s+/g, ' ');
    // A short beat so the "printing" state is felt, not flashed.
    const beat = new Promise((r) => setTimeout(r, 900));

    if (supabase) {
      const [{ data: row, error }] = await Promise.all([
        supabase.rpc('register_guest', { p_full_name: fullName, p_phone: data.phone, p_email: data.email || null }),
        beat,
      ]);
      if (error || !row) {
        setPrinting(false);
        const msg = error?.message ?? '';
        if (msg.includes('phone_taken')) {
          setError('phone', { message: 'Nomor ini sudah dipakai daftar dengan nama lain. Pakai nama yang sama seperti saat daftar, atau hubungi panitia.' });
        } else if (msg.includes('registration_closed')) {
          setSubmitError('Pendaftaran sudah ditutup. Hubungi panitia kalau kamu seharusnya ikut.');
        } else {
          setSubmitError(friendlyError(error));
        }
        return;
      }
      setTicket(fromRow(row as GuestRow));
      return;
    }

    const guest: Guest = {
      id: generateTicketId(),
      fullName,
      phone: data.phone,
      email: data.email || undefined,
      registeredAt: new Date().toISOString(),
    };
    await beat;
    upsertGuest(guest);
    setTicket(guest);
  };

  return (
    <form className="reg-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <motion.p
        className="reg-form__kicker"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
      >
        Registrasi · 1 menit
      </motion.p>
      <h2 className="reg-form__title">
        <span className="reg-form__mask">
          <motion.span initial={{ y: '100%' }} animate={{ y: '0%' }} transition={{ duration: 0.8, ease }}>
            Daftar dulu,
          </motion.span>
        </span>
        <span className="reg-form__mask">
          <motion.em initial={{ y: '100%' }} animate={{ y: '0%' }} transition={{ duration: 0.8, ease, delay: 0.08 }}>
            nyanyi kemudian.
          </motion.em>
        </span>
      </h2>

      <Field id="fullName" label="Nama lengkap" error={errors.fullName?.message} index={0}>
        <input
          id="fullName"
          className="field__input"
          autoComplete="name"
          placeholder="Nama kamu"
          aria-invalid={!!errors.fullName}
          aria-describedby="fullName-error"
          {...register('fullName')}
        />
      </Field>

      <Field id="phone" label="Nomor WhatsApp" error={errors.phone?.message} index={1}>
        <input
          id="phone"
          className="field__input"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0812 3456 7890"
          aria-invalid={!!errors.phone}
          aria-describedby="phone-error"
          {...register('phone')}
        />
      </Field>

      <Field id="email" label="Email" hint="opsional" error={errors.email?.message} index={2}>
        <input
          id="email"
          className="field__input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="kamu@email.com"
          aria-invalid={!!errors.email}
          aria-describedby="email-error"
          {...register('email')}
        />
      </Field>

      <motion.div
        className="reg-form__submit"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease, delay: 0.45 }}
      >
        <button type="submit" className="pill pill--ink reg-form__btn" disabled={printing}>
          {printing ? (
            <>
              <span className="reg-form__eq" aria-hidden="true"><i /><i /><i /><i /></span>
              Mencetak tiket…
            </>
          ) : (
            <>Ambil tiket <span aria-hidden="true">→</span></>
          )}
        </button>
        {submitError && <p className="reg-form__alert" role="alert">{submitError}</p>}
        <p className="reg-form__fine">Data cuma dipakai buat daftar tamu acara ini. Sudah pernah daftar? Isi nama dan nomor yang sama untuk ambil tiketmu lagi.</p>
      </motion.div>
    </form>
  );
}
