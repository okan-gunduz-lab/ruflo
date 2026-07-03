'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BellIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ArrowRightIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { RequestCard } from '@/features/requests/components/request-card';
import { MatchCard } from '@/features/matches/components/match-card';
import { useProfile } from '@/hooks/use-session';
import { useMyRequests, useSearchFeed } from '@/features/requests/hooks';
import { useMyMatches } from '@/features/matches/hooks';
import { useUnreadCounts } from '@/features/notifications/hooks';
import { formatDateShort } from '@/lib/utils';

function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-bold text-ink-900">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center gap-0.5 text-sm font-semibold text-brand-600">
          Alle <ArrowRightIcon className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const myRequests = useMyRequests();
  const feed = useSearchFeed();
  const matches = useMyMatches();
  const unread = useUnreadCounts();

  const openRequests = (myRequests.data ?? []).filter((r) => r.status === 'offen');
  const suggested = feed.results.slice(0, 3);
  const upcoming = (matches.data ?? []).filter((m) => m.status === 'bestaetigt').slice(0, 3);

  return (
    <div>
      <Header
        large
        title={`Servus${profile?.name ? ', ' + profile.name.split(' ')[0] : ''} 👋`}
        subtitle="Bereit für das nächste Testspiel?"
        action={
          <Link
            href="/notifications"
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm"
            aria-label="Benachrichtigungen"
          >
            <BellIcon className="h-6 w-6 text-ink-700" />
            {unread.total > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </Link>
        }
      />

      <div className="space-y-8 px-4 pt-2">
        {/* Hero CTA */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <CardBody className="space-y-3">
              <div className="flex items-center gap-2">
                <SparklesIcon className="h-5 w-5" />
                <span className="text-sm font-semibold opacity-90">In 20 Sekunden</span>
              </div>
              <p className="text-xl font-extrabold leading-tight">
                Erstelle ein Gesuch und finde sofort passende Gegner.
              </p>
              <Button
                variant="secondary"
                size="md"
                className="bg-white text-brand-700 hover:bg-white/90"
                onClick={() => router.push('/create')}
              >
                <PlusIcon className="h-5 w-5" /> Gesuch erstellen
              </Button>
            </CardBody>
          </Card>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Offene Gesuche', value: openRequests.length, href: '/matches?tab=open' },
            { label: 'Bestätigt', value: upcoming.length, href: '/matches' },
            { label: 'Neue Chats', value: unread.messages, href: '/messages' },
          ].map((s) => (
            <Link key={s.label} href={s.href}>
              <Card interactive className="text-center">
                <CardBody className="px-2 py-4">
                  <p className="text-2xl font-extrabold text-brand-600">{s.value}</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-tight text-ink-500">{s.label}</p>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>

        {/* Suggested opponents */}
        <section>
          <SectionHeader title="Passende Gegner" href="/search" />
          {feed.isLoading ? (
            <CardSkeletonList count={2} />
          ) : suggested.length ? (
            <div className="space-y-3">
              {suggested.map((r) => (
                <RequestCard key={r.id} request={r} onClick={() => router.push(`/requests/${r.id}`)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MagnifyingGlassIcon className="h-8 w-8" />}
              title="Noch keine passenden Gesuche"
              description="Sobald ein Verein in deiner Nähe sucht, erscheint es hier."
            />
          )}
        </section>

        {/* My open requests */}
        {openRequests.length > 0 && (
          <section>
            <SectionHeader title="Meine offenen Gesuche" href="/matches?tab=open" />
            <div className="space-y-3">
              {openRequests.slice(0, 2).map((r) => (
                <RequestCard key={r.id} request={r} onClick={() => router.push(`/requests/${r.id}`)} />
              ))}
            </div>
          </section>
        )}

        {/* Upcoming matches */}
        {upcoming.length > 0 && (
          <section>
            <SectionHeader title="Nächste Spiele" href="/matches" />
            <div className="space-y-3">
              {upcoming.map((m) => (
                <MatchCard key={m.id} match={m} onClick={() => router.push(`/matches/${m.id}`)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
