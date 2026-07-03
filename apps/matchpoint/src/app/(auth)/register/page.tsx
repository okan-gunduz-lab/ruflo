'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { registerSchema, type RegisterInput } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { BrandMark } from '@/features/auth/components/brand-mark';
import { useToast } from '@/stores/ui-store';

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterInput) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { name: values.name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Konto erstellt! Los geht’s.');
    router.replace('/onboarding');
    router.refresh();
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center">
        <BrandMark tagline={false} />
        <h2 className="mt-6 text-center text-lg font-bold text-ink-900">Trainer-Konto erstellen</h2>
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 space-y-4"
        >
          <Field label="Name" error={errors.name?.message}>
            <Input placeholder="Max Mustermann" autoComplete="name" invalid={!!errors.name} {...register('name')} />
          </Field>
          <Field label="E-Mail" error={errors.email?.message}>
            <Input type="email" inputMode="email" autoComplete="email" placeholder="trainer@verein.de" invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Passwort" error={errors.password?.message}>
            <Input type="password" autoComplete="new-password" placeholder="Mind. 6 Zeichen" invalid={!!errors.password} {...register('password')} />
          </Field>
          <Field label="Passwort bestätigen" error={errors.confirm?.message}>
            <Input type="password" autoComplete="new-password" placeholder="Wiederholen" invalid={!!errors.confirm} {...register('confirm')} />
          </Field>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
            Konto erstellen
          </Button>
        </motion.form>
      </div>

      <p className="mt-8 text-center text-sm text-ink-500">
        Bereits registriert?{' '}
        <Link href="/login" className="font-bold text-brand-600">
          Anmelden
        </Link>
      </p>
    </div>
  );
}
