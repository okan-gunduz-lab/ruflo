'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { loginSchema, type LoginInput } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { BrandMark } from '@/features/auth/components/brand-mark';
import { useToast } from '@/stores/ui-store';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      toast.error('E-Mail oder Passwort falsch');
      return;
    }
    router.replace(params.get('redirect') ?? '/dashboard');
    router.refresh();
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center">
        <BrandMark />
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit(onSubmit)}
          className="mt-10 space-y-4"
        >
          <Field label="E-Mail" error={errors.email?.message}>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="trainer@verein.de"
              invalid={!!errors.email}
              {...register('email')}
            />
          </Field>
          <Field label="Passwort" error={errors.password?.message}>
            <Input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              invalid={!!errors.password}
              {...register('password')}
            />
          </Field>
          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-600">
              Passwort vergessen?
            </Link>
          </div>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Anmelden
          </Button>
        </motion.form>
      </div>

      <p className="mt-8 text-center text-sm text-ink-500">
        Noch kein Konto?{' '}
        <Link href="/register" className="font-bold text-brand-600">
          Registrieren
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center" />}>
      <LoginForm />
    </Suspense>
  );
}
