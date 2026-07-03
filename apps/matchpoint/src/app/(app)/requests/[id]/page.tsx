'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  PaperAirplaneIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge, RequestStatusBadge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/input';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { InterestCard } from '@/features/applications/components/interest-card';
import { useRequestWithApplications } from '@/features/requests/hooks';
import { useProfile } from '@/hooks/use-session';
import {
  useSendInterest,
  useConfirmOpponent,
  useWithdrawInterest,
  useMyApplications,
} from '@/features/applications/hooks';
import { useToast } from '@/stores/ui-store';
import { formatDateLong, formatTime } from '@/lib/utils';
import { SURFACES } from '@/lib/constants';

export default function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { data: me } = useProfile();
  const { data, isLoading } = useRequestWithApplications(id);
  const myApps = useMyApplications();

  const sendInterest = useSendInterest();
  const confirmOpponent = useConfirmOpponent();
  const withdraw = useWithdrawInterest();

  const [interestOpen, setInterestOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<string | null>(null);

  if (isLoading || !data) {
    return (
      <div>
        <Header title="Gesuch" back />
        <div className="px-4">
          <CardSkeletonList count={2} />
        </div>
      </div>
    );
  }

  const { request, applications } = data;
  const isOwner = me?.id === request.created_by;
  const activeApps = applications.filter((a) => a.status !== 'withdrawn');
  const myApp = myApps.data?.find((a) => a.request_id === id && a.status !== 'withdrawn');
  const surface = SURFACES.find((s) => s.value === request.surface);

  async function handleSendInterest() {
    try {
      await sendInterest.mutateAsync({ requestId: id, message });
      toast.success('Interesse gesendet! Der Trainer wurde benachrichtigt.');
      setInterestOpen(false);
      setMessage('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  async function handleConfirm(appId: string) {
    try {
      const matchId = await confirmOpponent.mutateAsync(appId);
      toast.success('Gegner bestätigt! Spiel ist fix. ⚽');
      setPendingConfirm(null);
      router.replace(`/matches/${matchId}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Bestätigen fehlgeschlagen');
    }
  }

  return (
    <div>
      <Header title="Gesuch" back action={<RequestStatusBadge status={request.status} />} />

      <div className="space-y-6 px-4 pb-6">
        {/* Request summary */}
        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={request.club?.logo_url} name={request.club?.name ?? request.owner?.name} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold text-ink-900">{request.club?.name ?? 'Verein'}</p>
                <p className="truncate text-sm text-ink-500">
                  {request.team?.name ?? request.jahrgang}
                  {request.liga ? ` · ${request.liga}` : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm text-ink-700">
              <span className="flex items-center gap-2">
                <CalendarDaysIcon className="h-5 w-5 text-brand-500" />
                {formatDateLong(request.match_date)}
              </span>
              {request.kickoff_time && (
                <span className="flex items-center gap-2">
                  <ClockIcon className="h-5 w-5 text-brand-500" />
                  {formatTime(request.kickoff_time)} Uhr
                </span>
              )}
              <span className="flex items-center gap-2">
                <MapPinIcon className="h-5 w-5 text-brand-500" />
                {request.address || request.plz || 'Umkreis'} · {request.radius_km} km
              </span>
              {surface && (
                <span className="flex items-center gap-2">
                  <span className="text-lg">{surface.emoji}</span> {surface.label}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">
                {request.home_away === 'heim' ? 'Sucht Auswärtsspiel' : request.home_away === 'auswaerts' ? 'Sucht Heimspiel' : 'Heim oder Auswärts'}
              </Badge>
              {request.club && (
                <button onClick={() => router.push(`/clubs/${request.club!.id}`)}>
                  <Badge tone="grey">Vereinsprofil ansehen</Badge>
                </button>
              )}
            </div>

            {request.description && (
              <p className="rounded-2xl bg-ink-50 p-3 text-sm text-ink-600">{request.description}</p>
            )}
          </CardBody>
        </Card>

        {/* ── OWNER VIEW: manage interested opponents ── */}
        {isOwner ? (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <UsersIcon className="h-5 w-5 text-ink-700" />
              <h2 className="text-lg font-bold text-ink-900">
                Interessenten ({activeApps.filter((a) => a.status !== 'rejected').length})
              </h2>
            </div>

            {request.status === 'bestaetigt' && (
              <div className="mb-3 flex items-center gap-2 rounded-2xl bg-brand-50 p-3 text-sm font-medium text-brand-700">
                <CheckBadgeIcon className="h-5 w-5" />
                Gegner bestätigt — Spiel ist fix.
              </div>
            )}

            {activeApps.length === 0 ? (
              <EmptyState
                icon={<UsersIcon className="h-8 w-8" />}
                title="Noch keine Interessenten"
                description="Sobald ein Verein Interesse sendet, erscheint er hier. Wir benachrichtigen dich."
              />
            ) : (
              <div className="space-y-3">
                {activeApps.map((app) => (
                  <InterestCard
                    key={app.id}
                    application={app}
                    canDecide={request.status === 'offen'}
                    confirming={pendingConfirm === app.id && confirmOpponent.isPending}
                    onConfirm={() => setPendingConfirm(app.id)}
                    onReject={() => toast.info('Tipp: Bestätige einfach den Wunschgegner — alle anderen werden automatisch abgesagt.')}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* ── VISITOR VIEW: send interest ── */
          <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-app border-t border-ink-100 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
            {myApp ? (
              myApp.status === 'accepted' ? (
                <Button fullWidth size="lg" onClick={() => router.push('/matches')}>
                  <CheckBadgeIcon className="h-5 w-5" /> Bestätigt — zu meinen Spielen
                </Button>
              ) : myApp.status === 'rejected' ? (
                <Button fullWidth size="lg" variant="outline" disabled>
                  Gegner wurde bereits gefunden
                </Button>
              ) : (
                <Button
                  fullWidth
                  size="lg"
                  variant="outline"
                  loading={withdraw.isPending}
                  onClick={async () => {
                    await withdraw.mutateAsync(myApp.id);
                    toast.info('Interesse zurückgezogen');
                  }}
                >
                  Interesse zurückziehen
                </Button>
              )
            ) : request.status !== 'offen' ? (
              <Button fullWidth size="lg" disabled variant="outline">
                Gesuch geschlossen
              </Button>
            ) : (
              <Button fullWidth size="lg" onClick={() => setInterestOpen(true)}>
                <PaperAirplaneIcon className="h-5 w-5" /> Interesse senden
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Send interest sheet */}
      <Sheet
        open={interestOpen}
        onClose={() => setInterestOpen(false)}
        title="Interesse senden"
        footer={
          <Button fullWidth size="lg" loading={sendInterest.isPending} onClick={handleSendInterest}>
            Interesse senden
          </Button>
        }
      >
        <p className="mb-3 text-sm text-ink-500">
          Der Trainer sieht dein Vereinsprofil und deine Nachricht. Er bestätigt anschließend einen Gegner.
        </p>
        <Textarea
          placeholder="Kurze Nachricht (optional) — z.B. „Würden gerne bei euch spielen, passt der Termin?“"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={400}
        />
      </Sheet>

      {/* Confirm-opponent confirmation dialog */}
      <Sheet
        open={!!pendingConfirm}
        onClose={() => setPendingConfirm(null)}
        title="Gegner bestätigen?"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setPendingConfirm(null)}>
              Abbrechen
            </Button>
            <Button loading={confirmOpponent.isPending} onClick={() => pendingConfirm && handleConfirm(pendingConfirm)}>
              Ja, bestätigen
            </Button>
          </div>
        }
      >
        <p className="text-sm text-ink-600">
          Wenn du diesen Gegner bestätigst, wird das Spiel <b>fix</b> und alle anderen Interessenten
          werden <b>automatisch abgesagt</b>. Es kann keine Doppelbuchung geben.
        </p>
      </Sheet>
    </div>
  );
}
