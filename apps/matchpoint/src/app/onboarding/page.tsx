'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ProfileForm } from '@/features/profile/components/profile-form';
import { useSaveProfile } from '@/features/profile/hooks';
import { useToast } from '@/stores/ui-store';

export default function OnboardingPage() {
  const router = useRouter();
  const toast = useToast();
  const save = useSaveProfile();

  return (
    <div className="min-h-[100dvh] bg-ink-50 px-5 pb-12 pt-[max(2rem,env(safe-area-inset-top))]">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Willkommen! 👋</h1>
        <p className="mt-1 text-sm text-ink-500">
          Richte dein Trainer-Profil ein, damit wir passende Gegner für dich finden.
        </p>
      </motion.div>

      <div className="mt-6 rounded-3xl bg-white p-5 shadow-card">
        <ProfileForm
          submitLabel="Profil speichern & loslegen"
          onSubmit={async (values) => {
            try {
              await save.mutateAsync(values);
              toast.success('Profil gespeichert!');
              router.replace('/dashboard');
              router.refresh();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : 'Speichern fehlgeschlagen');
            }
          }}
        />
      </div>
    </div>
  );
}
