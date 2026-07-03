'use client';

import { use, useEffect, useState } from 'react';
import { Squares2X2Icon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { usePlayers, useLineup, useSaveLineup } from '@/features/team/hooks';
import { useProfile } from '@/hooks/use-session';
import { useToast } from '@/stores/ui-store';
import type { FormationType, Player } from '@/types';

const FORMATIONS: FormationType[] = ['4-4-2', '4-3-3', '3-5-2', '5-3-2', '4-2-3-1', '3-4-3'];

export default function LineupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const { data: me } = useProfile();
  const teamId = me?.team_id ?? '';
  const players = usePlayers(teamId);
  const lineup = useLineup(id, teamId);
  const save = useSaveLineup(id, teamId);

  const [formation, setFormation] = useState<FormationType>('4-4-2');
  const [starters, setStarters] = useState<string[]>([]);
  const [subs, setSubs] = useState<string[]>([]);

  useEffect(() => {
    if (lineup.data) {
      setFormation(lineup.data.formation);
      setStarters(lineup.data.starters);
      setSubs(lineup.data.substitutes);
    }
  }, [lineup.data]);

  const active = (players.data ?? []).filter((p) => p.active);

  function cycle(p: Player) {
    const inStart = starters.includes(p.id);
    const inSub = subs.includes(p.id);
    if (!inStart && !inSub) {
      if (starters.length >= 11) {
        toast.info('Startelf ist voll (11). Spieler kommt auf die Bank.');
        setSubs([...subs, p.id]);
      } else setStarters([...starters, p.id]);
    } else if (inStart) {
      setStarters(starters.filter((x) => x !== p.id));
      setSubs([...subs, p.id]);
    } else {
      setSubs(subs.filter((x) => x !== p.id));
    }
  }

  function roleOf(pid: string): 'start' | 'sub' | null {
    if (starters.includes(pid)) return 'start';
    if (subs.includes(pid)) return 'sub';
    return null;
  }

  async function handleSave() {
    try {
      await save.mutateAsync({ formation, starters, substitutes: subs });
      toast.success('Aufstellung gespeichert');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  const lines = formation.split('-').map(Number);

  return (
    <div>
      <Header large title="Aufstellung" subtitle={`${starters.length}/11 in der Startelf`} back />

      <div className="space-y-5 px-4 pb-4">
        {players.isLoading ? (
          <Skeleton className="h-40 rounded-3xl" />
        ) : active.length === 0 ? (
          <EmptyState
            icon={<Squares2X2Icon className="h-8 w-8" />}
            title="Kein Kader vorhanden"
            description="Lege zuerst deinen Kader an."
            action={<Button onClick={() => (window.location.href = '/squad')}>Zum Kader</Button>}
          />
        ) : (
          <>
            <div>
              <span className="mb-2 block text-sm font-semibold text-ink-800">Formation</span>
              <Select value={formation} onChange={(e) => setFormation(e.target.value as FormationType)}>
                {FORMATIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </Select>
            </div>

            {/* Pitch preview */}
            <Card className="overflow-hidden">
              <div className="relative bg-gradient-to-b from-brand-600 to-brand-700 p-4">
                <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/30" />
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
                <div className="flex flex-col gap-4 py-2">
                  {/* GK */}
                  <div className="flex justify-center">
                    <PitchDot n={starters.length >= 1 ? 1 : 0} />
                  </div>
                  {lines.map((count, i) => (
                    <div key={i} className="flex justify-center gap-3">
                      {Array.from({ length: count }).map((_, j) => (
                        <PitchDot key={j} n={1} filled />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Player picker */}
            <div className="space-y-2">
              <p className="text-sm font-bold text-ink-900">Kader antippen: Startelf → Bank → raus</p>
              {active.map((p) => {
                const role = roleOf(p.id);
                return (
                  <Card key={p.id} interactive onClick={() => cycle(p)}>
                    <CardBody className="flex items-center gap-3 py-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink-100 font-black text-ink-700">
                        {p.number ?? '–'}
                      </div>
                      <span className="flex-1 font-semibold text-ink-900">
                        {p.first_name} {p.last_name}
                      </span>
                      {role === 'start' && <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">Startelf</span>}
                      {role === 'sub' && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">Bank</span>}
                    </CardBody>
                  </Card>
                );
              })}
            </div>

            <Button fullWidth size="lg" loading={save.isPending} onClick={handleSave}>
              Aufstellung speichern
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function PitchDot({ n, filled }: { n: number; filled?: boolean }) {
  if (n === 0) return null;
  return (
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${
        filled ? 'bg-white text-brand-700' : 'bg-white/70 text-brand-700'
      }`}
    >
      ●
    </span>
  );
}
