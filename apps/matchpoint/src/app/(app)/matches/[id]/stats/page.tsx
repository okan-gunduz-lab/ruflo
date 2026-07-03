'use client';

import { use, useEffect, useState } from 'react';
import { ChartBarIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useMatch } from '@/features/matches/hooks';
import { usePlayers, useMatchEvents, useAddEvent, useDeleteEvent, useSaveScore } from '@/features/team/hooks';
import { useProfile } from '@/hooks/use-session';
import { useToast } from '@/stores/ui-store';
import type { EventType } from '@/types';

const EVENT_META: Record<EventType, { label: string; emoji: string }> = {
  goal: { label: 'Tor', emoji: '⚽' },
  assist: { label: 'Vorlage', emoji: '🅰️' },
  yellow: { label: 'Gelbe Karte', emoji: '🟨' },
  red: { label: 'Rote Karte', emoji: '🟥' },
  own_goal: { label: 'Eigentor', emoji: '🥅' },
};

export default function StatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const { data: me } = useProfile();
  const { data: match, isLoading } = useMatch(id);
  const teamId = me?.team_id ?? '';
  const players = usePlayers(teamId);
  const events = useMatchEvents(id);
  const addEvent = useAddEvent(id, teamId);
  const delEvent = useDeleteEvent(id);
  const saveScore = useSaveScore(id);

  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [evPlayer, setEvPlayer] = useState('');
  const [evType, setEvType] = useState<EventType>('goal');
  const [evMinute, setEvMinute] = useState('');

  useEffect(() => {
    if (match) {
      setHome(match.home_score?.toString() ?? '');
      setAway(match.away_score?.toString() ?? '');
    }
  }, [match]);

  if (isLoading || !match) {
    return (
      <div>
        <Header title="Statistik" back />
        <div className="px-4"><Skeleton className="h-40 rounded-3xl" /></div>
      </div>
    );
  }

  const homeName = match.home_team?.name ?? 'Heim';
  const awayName = match.away_team?.name ?? 'Gast';
  const active = (players.data ?? []).filter((p) => p.active);
  const playerName = (pid: string | null) => {
    const p = active.find((x) => x.id === pid);
    return p ? `${p.first_name} ${p.last_name}` : 'Team';
  };

  async function handleSaveScore() {
    const h = parseInt(home, 10);
    const a = parseInt(away, 10);
    if (Number.isNaN(h) || Number.isNaN(a)) {
      toast.error('Bitte Ergebnis eintragen');
      return;
    }
    try {
      await saveScore.mutateAsync({ home: h, away: a });
      toast.success('Ergebnis gespeichert');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  async function handleAddEvent() {
    try {
      await addEvent.mutateAsync({
        playerId: evPlayer || null,
        type: evType,
        minute: evMinute ? parseInt(evMinute, 10) : null,
      });
      setSheetOpen(false);
      setEvPlayer('');
      setEvMinute('');
      toast.success('Eintrag hinzugefügt');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  return (
    <div>
      <Header large title="Statistik" subtitle="Ergebnis & Spielereignisse" back />

      <div className="space-y-5 px-4 pb-4">
        {/* Score */}
        <Card>
          <CardBody className="space-y-4">
            <h3 className="text-sm font-bold text-ink-900">Endergebnis</h3>
            <div className="flex items-center justify-center gap-3">
              <div className="flex-1 text-center">
                <p className="mb-2 line-clamp-1 text-xs font-semibold text-ink-500">{homeName}</p>
                <Input inputMode="numeric" className="text-center text-2xl font-black" value={home} onChange={(e) => setHome(e.target.value)} placeholder="0" />
              </div>
              <span className="text-2xl font-black text-ink-300">:</span>
              <div className="flex-1 text-center">
                <p className="mb-2 line-clamp-1 text-xs font-semibold text-ink-500">{awayName}</p>
                <Input inputMode="numeric" className="text-center text-2xl font-black" value={away} onChange={(e) => setAway(e.target.value)} placeholder="0" />
              </div>
            </div>
            <Button fullWidth loading={saveScore.isPending} onClick={handleSaveScore}>
              Ergebnis speichern
            </Button>
          </CardBody>
        </Card>

        {/* Events */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-bold text-ink-900">Spielbericht</h3>
            <Button size="sm" onClick={() => setSheetOpen(true)}>
              <PlusIcon className="h-4 w-4" /> Eintrag
            </Button>
          </div>

          {events.isLoading ? (
            <Skeleton className="h-24 rounded-3xl" />
          ) : (events.data ?? []).length === 0 ? (
            <EmptyState icon={<ChartBarIcon className="h-8 w-8" />} title="Noch keine Einträge" description="Trage Tore, Vorlagen und Karten ein." />
          ) : (
            <div className="space-y-2">
              {(events.data ?? []).map((ev) => (
                <Card key={ev.id}>
                  <CardBody className="flex items-center gap-3 py-3">
                    <span className="text-xl">{EVENT_META[ev.type].emoji}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-ink-900">{playerName(ev.player_id)}</p>
                      <p className="text-xs text-ink-500">
                        {EVENT_META[ev.type].label}
                        {ev.minute != null ? ` · ${ev.minute}'` : ''}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await delEvent.mutateAsync(ev.id);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-500"
                      aria-label="Löschen"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add event sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Eintrag hinzufügen"
        footer={
          <Button fullWidth size="lg" loading={addEvent.isPending} onClick={handleAddEvent}>
            Hinzufügen
          </Button>
        }
      >
        <div className="space-y-4 pb-2">
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">Typ</span>
            <Select value={evType} onChange={(e) => setEvType(e.target.value as EventType)}>
              {(Object.keys(EVENT_META) as EventType[]).map((t) => (
                <option key={t} value={t}>{EVENT_META[t].emoji} {EVENT_META[t].label}</option>
              ))}
            </Select>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">Spieler</span>
            <Select value={evPlayer} onChange={(e) => setEvPlayer(e.target.value)}>
              <option value="">– Team –</option>
              {active.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.number ? `#${p.number} ` : ''}{p.first_name} {p.last_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink-800">Minute (optional)</span>
            <Input inputMode="numeric" placeholder="45" value={evMinute} onChange={(e) => setEvMinute(e.target.value)} />
          </div>
        </div>
      </Sheet>
    </div>
  );
}
