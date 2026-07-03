'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdjustmentsHorizontalIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { RequestCard } from '@/features/requests/components/request-card';
import { FilterSheet } from '@/features/requests/components/filter-sheet';
import { useSearchFeed } from '@/features/requests/hooks';
import { useFilterStore } from '@/stores/filter-store';

export default function SearchPage() {
  const router = useRouter();
  const [filterOpen, setFilterOpen] = useState(false);
  const feed = useSearchFeed();
  const activeCount = useFilterStore((s) => s.activeCount());

  return (
    <div>
      <Header
        large
        title="Gegner finden"
        subtitle={feed.results.length ? `${feed.results.length} passende Gesuche` : 'Passende Testspiele in deiner Nähe'}
        action={
          <button
            onClick={() => setFilterOpen(true)}
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm"
            aria-label="Filter"
          >
            <AdjustmentsHorizontalIcon className="h-6 w-6 text-ink-700" />
            {activeCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                {activeCount}
              </span>
            )}
          </button>
        }
      />

      <div className="px-4">
        {feed.isLoading ? (
          <CardSkeletonList count={4} />
        ) : feed.isError ? (
          <EmptyState
            title="Etwas ist schiefgelaufen"
            description="Bitte versuche es später erneut."
            action={<Button onClick={() => feed.refetch()}>Neu laden</Button>}
          />
        ) : feed.results.length === 0 ? (
          <EmptyState
            icon={<MagnifyingGlassIcon className="h-8 w-8" />}
            title="Keine Gesuche gefunden"
            description={activeCount ? 'Passe deine Filter an, um mehr Gegner zu sehen.' : 'Aktuell sucht kein Verein in deiner Nähe. Erstelle selbst ein Gesuch!'}
            action={
              activeCount ? (
                <Button variant="outline" onClick={() => useFilterStore.getState().reset()}>
                  Filter zurücksetzen
                </Button>
              ) : (
                <Button onClick={() => router.push('/create')}>Gesuch erstellen</Button>
              )
            }
          />
        ) : (
          <div className="space-y-3 pb-4">
            {feed.results.map((r) => (
              <RequestCard key={r.id} request={r} onClick={() => router.push(`/requests/${r.id}`)} />
            ))}
          </div>
        )}
      </div>

      <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} />
    </div>
  );
}
