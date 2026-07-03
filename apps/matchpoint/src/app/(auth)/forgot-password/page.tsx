'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { EnvelopeOpenIcon } from '@heroicons/react/24/outline';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { BrandMark } from '@/features/auth/components/brand-mark';
import { useToast } from '@/stores/ui-store';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: ForgotPasswordInput) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center">
        <BrandMark tagline={false} />
        {sent ? (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-50 text-brand-500">
              <EnvelopeOpenIcon className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-ink-900">E-Mail unterwegs</h2>
            <p className="mt-2 text-sm text-ink-500">
              Prüfe dein Postfach und folge dem Link, um dein Passwort zurückzusetzen.
            </p>
          </motion.div>
        ) : (
          <>
            <h2 className="mt-6 text-center text-lg font-bold text-ink-900">Passwort vergessen</h2>
            <p className="mt-1 text-center text-sm text-ink-500">
              Wir senden dir einen Link zum Zurücksetzen.
            </p>
            <motion.form
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleSubmit(onSubmit)}
              className="mt-6 space-y-4"
            >
              <Field label="E-Mail" error={errors.email?.message}>
                <Input type="email" inputMode="email" placeholder="trainer@verein.de" invalid={!!errors.email} {...register('email')} />
              </Field>
              <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
                Link senden
              </Button>
            </motion.form>
          </>
        )}
      </div>
      <p className="mt-8 text-center text-sm text-ink-500">
        <Link href="/login" className="font-bold text-brand-600">
          Zurück zur Anmeldung
        </Link>
      </p>
    </div>
  );
}
