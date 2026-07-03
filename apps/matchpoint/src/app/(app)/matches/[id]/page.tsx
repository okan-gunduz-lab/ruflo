'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  ChatBubbleLeftRightIcon,
  ArrowTopRightOnSquareIcon,
  CalendarIcon,
  StarIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  Squares2X2Icon,
  ChartBarIcon,
  ChatBubbleOvalLeftEllipsisIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { MatchStatusBadge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { RatingSheet } from '@/features/matches/components/rating-sheet';
import { useMatch, useCancelMatch } from '@/features/matches/hooks';
import { useProfile } from '@/hooks/use-session';
import { useToast } from '@/stores/ui-store';
import {
  formatDateLong,
  formatTime,
  whatsappLink,
  mapsLink,
  buildICS,
  downloadICS,
} from '@/lib/utils';

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { data: me } = useProfile();
  const { data: match, isLoading } = useMatch(id);
  const cancel = useCancelMatch();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [ratingOpen, setRatingOpen] = useState(false);

  if (isLoading || !match) {
    return (
      <div>
        <Header title="Spiel" back />
        <div className="space-y-3 px-4">
          <Skeleton className="h-40 rounded-3xl" />
          <Skeleton className="h-32 rounded-3xl" />
        </div>
      </div>
    );
  }

  const iAmHome = me?.id === match.home_coach_id;
  const opponentCoach = iAmHome ? match.away_coach : match.home_coach;
  const opponentClub = iAmHome ? match.away_club : match.home_club;
  const myTeamId = iAmHome ? match.home_team_id : match.away_team_id;
  const homeName = match.home_team?.name ?? match.home_coach?.name ?? 'Heim';
  const awayName = match.away_team?.name ?? match.away_coach?.name ?? 'Gast';
  const cancelled = match.status === 'abgesagt';
  const wa = whatsappLink(opponentCoach?.phone, `Hallo ${opponentCoach?.name ?? ''}, wegen unserem Testspiel…`);

  const teamMgmt = [
    { href: `/squad`, icon: UserGroupIcon, label: 'Kader', desc: 'Spieler verwalten' },
    { href: `/matches/${id}/availability`, icon: ClipboardDocumentListIcon, label: 'Spielerabfrage', desc: 'Wer ist dabei?' },
    { href: `/matches/${id}/lineup`, icon: Squares2X2Icon, label: 'Aufstellung', desc: 'Startelf & Formation' },
    { href: `/matches/${id}/stats`, icon: ChartBarIcon, label: 'Statistik', desc: 'Ergebnis & Tore' },
    { href: `/matches/${id}/team-chat`, icon: ChatBubbleOvalLeftEllipsisIcon, label: 'Teamchat', desc: 'Mit dem Team' },
  ];

  return (
    <div>
      <Header title="Testspiel" back action={<MatchStatusBadge status={match.status} />} />

      <div className="space-y-6 px-4 pb-6">
        {/* Scoreboard */}
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-ink-800 to-ink-900 px-4 py-5 text-white">
            <div className="flex items-center justify-around gap-2">
              <div className="flex flex-1 flex-col items-center gap-2 text-center">
                <Avatar name={homeName} size="lg" className="bg-white/15 text-white" />
                <span className="line-clamp-2 text-xs font-semibold">{homeName}</span>
              </div>
              <div className="flex flex-col items-center">
                {match.status === 'gespielt' && match.home_score != null ? (
                  <span className="text-3xl font-black">
                    {match.home_score}:{match.away_score}
                  </span>
                ) : (
                  <span className="text-lg font-black text-white/50">VS</span>
                )}
              </div>
              <div className="flex flex-1 flex-col items-center gap-2 text-center">
                <Avatar name={awayName} size="lg" className="bg-white/15 text-white" />
                <span className="line-clamp-2 text-xs font-semibold">{awayName}</span>
              </div>
            </div>
          </div>
        </Card>

        {cancelled && (
          <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            <p className="font-bold">Dieses Spiel wurde abgesagt.</p>
            {match.cancelled_reason && <p className="mt-1">Grund: {match.cancelled_reason}</p>}
          </div>
        )}

        {/* When & Where */}
        <Card>
          <CardBody className="space-y-3">
            <div className="space-y-2.5 text-sm text-ink-700">
              <span className="flex items-center gap-2.5">
                <CalendarDaysIcon className="h-5 w-5 text-brand-500" />
                {formatDateLong(match.match_date)}
              </span>
              {match.kickoff_time && (
                <span className="flex items-center gap-2.5">
                  <ClockIcon className="h-5 w-5 text-brand-500" /> {formatTime(match.kickoff_time)} Uhr
                </span>
              )}
              {match.address && (
                <span className="flex items-center gap-2.5">
                  <MapPinIcon className="h-5 w-5 text-brand-500" /> {match.address}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a href={mapsLink(match.address, match.lat, match.lng)} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" fullWidth>
                  <ArrowTopRightOnSquareIcon className="h-4 w-4" /> Navigation
                </Button>
              </a>
              <Button
                variant="outline"
                size="sm"
                fullWidth
                onClick={() =>
                  downloadICS(
                    `testspiel-${match.match_date}.ics`,
                    buildICS(match, `Testspiel: ${homeName} vs ${awayName}`),
                  )
                }
              >
                <CalendarIcon className="h-4 w-4" /> Kalender
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Opponent contact */}
        <Card>
          <CardBody className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink-400">Gegner-Kontakt</h2>
            <button
              onClick={() => opponentClub && router.push(`/clubs/${opponentClub.id}`)}
              className="flex w-full items-center gap-3 text-left"
            >
              <Avatar src={opponentClub?.logo_url} name={opponentClub?.name ?? opponentCoach?.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-ink-900">{opponentClub?.name ?? 'Verein'}</p>
                <p className="truncate text-sm text-ink-500">{opponentCoach?.name}</p>
              </div>
            </button>
            <div className="grid grid-cols-3 gap-2">
              {opponentCoach?.phone && (
                <a href={`tel:${opponentCoach.phone}`}>
                  <Button variant="outline" size="sm" fullWidth>
                    <PhoneIcon className="h-4 w-4" />
                  </Button>
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" fullWidth className="text-brand-600">
                    WhatsApp
                  </Button>
                </a>
              )}
              <Button variant="outline" size="sm" fullWidth onClick={() => router.push(`/messages/${id}`)}>
                <ChatBubbleLeftRightIcon className="h-4 w-4" /> Chat
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* ── TEAM MANAGEMENT ── */}
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink-900">Teammanagement</h2>
          <div className="grid grid-cols-2 gap-3">
            {teamMgmt.map((t) => (
              <Card key={t.href} interactive onClick={() => router.push(t.href)}>
                <CardBody className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <t.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-ink-900">{t.label}</p>
                    <p className="text-xs text-ink-500">{t.desc}</p>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>

        {/* Actions */}
        {!cancelled && (
          <div className="space-y-3">
            <Button variant="outline" fullWidth onClick={() => setRatingOpen(true)}>
              <StarIcon className="h-5 w-5" /> Gegner bewerten
            </Button>
            <Button variant="ghost" fullWidth className="text-red-500" onClick={() => setCancelOpen(true)}>
              Spiel absagen
            </Button>
          </div>
        )}
      </div>

      {/* Cancel sheet */}
      <Sheet
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Spiel absagen?"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Zurück
            </Button>
            <Button
              variant="danger"
              loading={cancel.isPending}
              onClick={async () => {
                try {
                  await cancel.mutateAsync({ matchId: id, reason });
                  toast.info('Spiel abgesagt. Der Gegner wurde benachrichtigt.');
                  setCancelOpen(false);
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
                }
              }}
            >
              Absagen
            </Button>
          </div>
        }
      >
        <p className="mb-3 text-sm text-ink-500">Der Gegner erhält eine Push-Mitteilung über die Absage.</p>
        <Textarea placeholder="Grund (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Sheet>

      {opponentClub && (
        <RatingSheet
          open={ratingOpen}
          onClose={() => setRatingOpen(false)}
          matchId={id}
          ratedClubId={opponentClub.id}
          clubName={opponentClub.name}
        />
      )}
    </div>
  );
}
