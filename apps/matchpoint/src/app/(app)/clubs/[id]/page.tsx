'use client';

import { use } from 'react';
import { MapPinIcon, UserGroupIcon, StarIcon } from '@heroicons/react/24/solid';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Stars } from '@/components/ui/stars';
import { Skeleton } from '@/components/ui/skeleton';
import { useClubProfile } from '@/features/clubs/hooks';
import { RATING_CRITERIA } from '@/lib/constants';

export default function ClubProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: club, isLoading } = useClubProfile(id);

  if (isLoading || !club) {
    return (
      <div>
        <Header title="Verein" back />
        <div className="space-y-3 px-4"><Skeleton className="h-40 rounded-3xl" /><Skeleton className="h-32 rounded-3xl" /></div>
      </div>
    );
  }

  return (
    <div>
      <Header title={club.name} back />

      <div className="space-y-5 px-4 pb-6">
        <Card>
          <CardBody className="space-y-3">
            <div className="flex items-center gap-4">
              <Avatar src={club.logo_url} name={club.name} size="xl" />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold text-ink-900">{club.name}</h1>
                {(club.city || club.bundesland) && (
                  <p className="flex items-center gap-1 text-sm text-ink-500">
                    <MapPinIcon className="h-4 w-4" /> {club.city}{club.bundesland ? `, ${club.bundesland}` : ''}
                  </p>
                )}
                {club.rating_count > 0 && (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <StarIcon className="h-4 w-4 text-amber-400" />
                    <span className="font-bold text-ink-900">{club.rating_avg?.toFixed(1)}</span>
                    <span className="text-xs text-ink-400">({club.rating_count} Bewertungen)</span>
                  </div>
                )}
              </div>
            </div>
            {club.description && <p className="text-sm text-ink-600">{club.description}</p>}
          </CardBody>
        </Card>

        {/* Rating breakdown */}
        {club.ratings_breakdown && (
          <Card>
            <CardBody className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-ink-400">Bewertungen</h2>
              {RATING_CRITERIA.map((c) => (
                <div key={c.key} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-ink-700">{c.label}</span>
                  <Stars value={Math.round(club.ratings_breakdown![c.key])} size="sm" />
                </div>
              ))}
            </CardBody>
          </Card>
        )}

        {/* Teams */}
        {club.teams.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-bold text-ink-900">Mannschaften</h2>
            <div className="space-y-2">
              {club.teams.map((t) => (
                <Card key={t.id}>
                  <CardBody className="flex items-center gap-3 py-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                      <UserGroupIcon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-ink-900">{t.name}</p>
                      <p className="text-xs text-ink-500">
                        {t.jahrgang}{t.liga ? ` · ${t.liga}` : ''}
                      </p>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Coaches */}
        {club.coaches.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-bold text-ink-900">Trainer</h2>
            <div className="flex flex-wrap gap-2">
              {club.coaches.map((c) => (
                <Badge key={c.id} tone="grey">{c.name}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
