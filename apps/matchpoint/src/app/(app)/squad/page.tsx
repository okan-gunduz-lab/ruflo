'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { PlusIcon, UserGroupIcon, PencilSquareIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { PlayerSheet } from '@/features/team/components/player-sheet';
import { usePlayers, useSavePlayer, useDeletePlayer } from '@/features/team/hooks';
import { useProfile } from '@/hooks/use-session';
import { useToast } from '@/stores/ui-store';
import type { Player } from '@/types';

const POS_LABEL: Record<string, string> = { TW: 'Torwart', ABW: 'Abwehr', MF: 'Mittelfeld', ST: 'Sturm' };

export default function SquadPage() {
  const toast = useToast();
  const { data: me } = useProfile();
  const players = usePlayers(me?.team_id);
  const save = useSavePlayer();
  const del = useDeletePlayer();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Player | null>(null);

  const active = (players.data ?? []).filter((p) => p.active);
  const inactive = (players.data ?? []).filter((p) => !p.active);

  function openNew() {
    setEditing(null);
    setSheetOpen(true);
  }
  function openEdit(p: Player) {
    setEditing(p);
    setSheetOpen(true);
  }

  async function handleSave(values: Partial<Player>) {
    if (!me?.team_id) {
      toast.error('Bitte zuerst Mannschaft im Profil anlegen');
      return;
    }
    try {
      await save.mutateAsync({ ...values, team_id: me.team_id });
      toast.success('Spieler gespeichert');
      setSheetOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  function PlayerRow({ p }: { p: Player }) {
    return (
      <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card className={p.active ? '' : 'opacity-60'}>
          <CardBody className="flex items-center gap-3 py-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 font-black text-brand-700">
              {p.number ?? '–'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink-900">
                {p.first_name} {p.last_name}
              </p>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-500">
                {p.position && <Badge tone="grey">{POS_LABEL[p.position]}</Badge>}
                {p.birth_year && <span>Jg. {p.birth_year}</span>}
              </div>
            </div>
            <button
              onClick={() => openEdit(p)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-100 text-ink-600"
              aria-label="Bearbeiten"
            >
              <PencilSquareIcon className="h-4 w-4" />
            </button>
            <button
              onClick={async () => {
                if (confirm(`${p.first_name} löschen?`)) {
                  await del.mutateAsync(p.id);
                  toast.info('Spieler gelöscht');
                }
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-500"
              aria-label="Löschen"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </CardBody>
        </Card>
      </motion.div>
    );
  }

  return (
    <div>
      <Header
        large
        title="Kader"
        subtitle={active.length ? `${active.length} aktive Spieler` : 'Lege deinen Kader an'}
        back
        action={
          <button onClick={openNew} className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm" aria-label="Spieler hinzufügen">
            <PlusIcon className="h-6 w-6" strokeWidth={2.5} />
          </button>
        }
      />

      <div className="space-y-3 px-4 pb-4">
        {players.isLoading ? (
          <CardSkeletonList count={4} />
        ) : (players.data ?? []).length === 0 ? (
          <EmptyState
            icon={<UserGroupIcon className="h-8 w-8" />}
            title="Noch keine Spieler"
            description="Füge deine Spieler hinzu, um Verfügbarkeiten abzufragen und Aufstellungen zu planen."
            action={<Button onClick={openNew}>Ersten Spieler hinzufügen</Button>}
          />
        ) : (
          <>
            {active.map((p) => (
              <PlayerRow key={p.id} p={p} />
            ))}
            {inactive.length > 0 && (
              <>
                <p className="pt-3 text-sm font-bold uppercase tracking-wide text-ink-400">Inaktiv</p>
                {inactive.map((p) => (
                  <PlayerRow key={p.id} p={p} />
                ))}
              </>
            )}
          </>
        )}
      </div>

      <PlayerSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        player={editing}
        onSave={handleSave}
        saving={save.isPending}
      />
    </div>
  );
}
