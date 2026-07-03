'use client';

import { useRouter } from 'next/navigation';
import {
  UserGroupIcon,
  PencilSquareIcon,
  SparklesIcon,
  BuildingOffice2Icon,
  ArrowRightOnRectangleIcon,
  ChevronRightIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useProfile } from '@/hooks/use-session';
import { useMyClubAndTeam, useSubscription, useSignOut } from '@/features/profile/hooks';
import { SURFACES } from '@/lib/constants';

function Row({ icon: Icon, label, sub, onClick }: { icon: typeof UserGroupIcon; label: string; sub?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink-100 text-ink-600">
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1">
        <p className="font-semibold text-ink-900">{label}</p>
        {sub && <p className="text-xs text-ink-500">{sub}</p>}
      </div>
      <ChevronRightIcon className="h-5 w-5 text-ink-300" />
    </button>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: me, isLoading } = useProfile();
  const { data: ct } = useMyClubAndTeam();
  const { data: sub } = useSubscription();
  const signOut = useSignOut();

  const isPremium = sub?.tier === 'premium';

  return (
    <div>
      <Header large title="Profil" />

      <div className="space-y-5 px-4 pb-4">
        {/* Coach card */}
        <Card>
          <CardBody className="flex items-center gap-4">
            {isLoading ? (
              <Skeleton className="h-20 w-20 rounded-full" />
            ) : (
              <Avatar src={me?.avatar_url} name={me?.name} size="xl" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-extrabold text-ink-900">{me?.name ?? '—'}</p>
              <p className="truncate text-sm text-ink-500">{me?.email}</p>
              {me?.plz && (
                <p className="mt-1 flex items-center gap-1 text-xs text-ink-400">
                  <MapPinIcon className="h-3.5 w-3.5" /> {me.plz} {me.region ?? ''}
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Club & team */}
        {ct?.club && (
          <Card interactive onClick={() => router.push(`/clubs/${ct.club!.id}`)}>
            <CardBody className="flex items-center gap-3">
              <Avatar src={ct.club.logo_url} name={ct.club.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-ink-900">{ct.club.name}</p>
                <p className="truncate text-sm text-ink-500">
                  {ct.team?.name}
                  {ct.team?.liga ? ` · ${ct.team.liga}` : ''}
                </p>
                {ct.team?.surfaces?.length ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {ct.team.surfaces.map((s) => {
                      const m = SURFACES.find((x) => x.value === s);
                      return <Badge key={s} tone="grey">{m?.emoji} {m?.label}</Badge>;
                    })}
                  </div>
                ) : null}
              </div>
              <ChevronRightIcon className="h-5 w-5 text-ink-300" />
            </CardBody>
          </Card>
        )}

        {/* Subscription banner */}
        <Card
          interactive
          onClick={() => router.push('/profile/subscription')}
          className={isPremium ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white' : ''}
        >
          <CardBody className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${isPremium ? 'bg-white/20' : 'bg-amber-50 text-amber-600'}`}>
              <SparklesIcon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className={`font-bold ${isPremium ? 'text-white' : 'text-ink-900'}`}>
                {isPremium ? 'Premium aktiv' : 'MatchPoint Premium'}
              </p>
              <p className={`text-xs ${isPremium ? 'text-white/80' : 'text-ink-500'}`}>
                {isPremium ? 'Unbegrenzte Gesuche' : 'Unbegrenzte Gesuche für 4,99 €/Monat'}
              </p>
            </div>
            <ChevronRightIcon className={`h-5 w-5 ${isPremium ? 'text-white/70' : 'text-ink-300'}`} />
          </CardBody>
        </Card>

        {/* Menu */}
        <Card>
          <div className="divide-y divide-ink-100">
            <Row icon={UserGroupIcon} label="Kader verwalten" sub="Spieler anlegen & bearbeiten" onClick={() => router.push('/squad')} />
            <Row icon={BuildingOffice2Icon} label="Turniere" sub="Turniere finden & erstellen" onClick={() => router.push('/tournaments')} />
            <Row icon={PencilSquareIcon} label="Profil bearbeiten" onClick={() => router.push('/profile/edit')} />
          </div>
        </Card>

        <button
          onClick={async () => {
            await signOut.mutateAsync();
            router.replace('/login');
            router.refresh();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 font-semibold text-red-500 shadow-card"
        >
          <ArrowRightOnRectangleIcon className="h-5 w-5" /> Abmelden
        </button>

        <p className="pb-2 text-center text-xs text-ink-400">MatchPoint · Finde Testspiele in Sekunden</p>
      </div>
    </div>
  );
}
