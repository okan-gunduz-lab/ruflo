'use client';

import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Skeleton } from '@/components/ui/skeleton';
import { ProfileForm } from '@/features/profile/components/profile-form';
import { useProfile } from '@/hooks/use-session';
import { useMyClubAndTeam, useSaveProfile } from '@/features/profile/hooks';
import { useToast } from '@/stores/ui-store';
import type { SurfaceType } from '@/types';

export default function EditProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const { data: me, isLoading } = useProfile();
  const { data: ct, isLoading: ctLoading } = useMyClubAndTeam();
  const save = useSaveProfile();

  if (isLoading || ctLoading) {
    return (
      <div>
        <Header title="Profil bearbeiten" back />
        <div className="px-4"><Skeleton className="h-96 rounded-3xl" /></div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Profil bearbeiten" back />
      <div className="px-4 pb-6">
        <div className="rounded-3xl bg-white p-5 shadow-card">
          <ProfileForm
            submitLabel="Änderungen speichern"
            defaultValues={{
              name: me?.name ?? '',
              phone: me?.phone ?? '',
              club_name: ct?.club?.name ?? '',
              team_name: ct?.team?.name ?? '',
              jahrgang: ct?.team?.jahrgang ?? '',
              liga: ct?.team?.liga ?? '',
              leistungsniveau: ct?.team?.leistungsniveau ?? '',
              home_stadium: ct?.team?.home_stadium ?? '',
              surfaces: (ct?.team?.surfaces ?? []) as SurfaceType[],
              region: me?.region ?? '',
              plz: me?.plz ?? '',
              bundesland: me?.bundesland ?? '',
            }}
            onSubmit={async (values) => {
              try {
                await save.mutateAsync(values);
                toast.success('Profil aktualisiert');
                router.back();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
