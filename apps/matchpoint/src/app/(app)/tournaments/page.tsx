'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrophyIcon,
  PlusIcon,
  CalendarDaysIcon,
  MapPinIcon,
  UsersIcon,
  CurrencyEuroIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet } from '@/components/ui/sheet';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Chip } from '@/components/ui/segmented';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useTournaments, useCreateTournament, useRegisterTournament } from '@/features/tournaments/hooks';
import { useToast } from '@/stores/ui-store';
import { formatDateShort } from '@/lib/utils';
import { JAHRGAENGE } from '@/lib/constants';

export default function TournamentsPage() {
  const toast = useToast();
  const tournaments = useTournaments();
  const create = useCreateTournament();
  const register = useRegisterTournament();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', tournament_date: '', location: '', address: '', entry_fee: '', max_teams: '8', description: '' });
  const [jahrgaenge, setJahrgaenge] = useState<Set<string>>(new Set());

  function toggleJg(j: string) {
    setJahrgaenge((prev) => {
      const n = new Set(prev);
      n.has(j) ? n.delete(j) : n.add(j);
      return n;
    });
  }

  async function handleCreate() {
    if (!form.title || !form.tournament_date) {
      toast.error('Bitte Titel und Datum angeben');
      return;
    }
    try {
      await create.mutateAsync({
        title: form.title,
        tournament_date: form.tournament_date,
        location: form.location,
        address: form.address,
        entry_fee: Number(form.entry_fee || 0),
        jahrgaenge: [...jahrgaenge],
        max_teams: Number(form.max_teams || 8),
        description: form.description,
      });
      toast.success('Turnier erstellt! 🏆');
      setOpen(false);
      setForm({ title: '', tournament_date: '', location: '', address: '', entry_fee: '', max_teams: '8', description: '' });
      setJahrgaenge(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  return (
    <div>
      <Header
        large
        title="Turniere"
        subtitle="Finde & erstelle Turniere"
        back
        action={
          <button onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm" aria-label="Turnier erstellen">
            <PlusIcon className="h-6 w-6" strokeWidth={2.5} />
          </button>
        }
      />

      <div className="space-y-3 px-4 pb-4">
        {tournaments.isLoading ? (
          <CardSkeletonList count={3} />
        ) : (tournaments.data ?? []).length === 0 ? (
          <EmptyState
            icon={<TrophyIcon className="h-8 w-8" />}
            title="Noch keine Turniere"
            description="Erstelle das erste Turnier für deine Region."
            action={<Button onClick={() => setOpen(true)}>Turnier erstellen</Button>}
          />
        ) : (
          (tournaments.data ?? []).map((t) => {
            const full = t.registration_count >= t.max_teams;
            return (
              <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card>
                  <CardBody className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-ink-900">{t.title}</h3>
                        <p className="text-sm text-ink-500">{t.club?.name}</p>
                      </div>
                      <Badge tone={full ? 'amber' : 'green'}>{full ? 'Warteliste' : 'Offen'}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm text-ink-600">
                      <span className="flex items-center gap-1.5"><CalendarDaysIcon className="h-4 w-4 text-brand-500" />{formatDateShort(t.tournament_date)}</span>
                      {t.location && <span className="flex items-center gap-1.5"><MapPinIcon className="h-4 w-4 text-brand-500" />{t.location}</span>}
                      <span className="flex items-center gap-1.5"><UsersIcon className="h-4 w-4 text-brand-500" />{t.registration_count}/{t.max_teams} Teams</span>
                      {t.entry_fee ? <span className="flex items-center gap-1.5"><CurrencyEuroIcon className="h-4 w-4 text-brand-500" />{Number(t.entry_fee).toFixed(2)} €</span> : null}
                    </div>
                    {t.jahrgaenge?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {t.jahrgaenge.map((j) => <Badge key={j} tone="grey">{j}</Badge>)}
                      </div>
                    ) : null}
                    {t.description && <p className="text-sm text-ink-500">{t.description}</p>}
                    <Button
                      fullWidth
                      variant={full ? 'outline' : 'primary'}
                      loading={register.isPending}
                      onClick={async () => {
                        try {
                          const status = await register.mutateAsync({ tournamentId: t.id, maxTeams: t.max_teams, currentCount: t.registration_count });
                          toast.success(status === 'waitlisted' ? 'Auf Warteliste gesetzt' : 'Angemeldet! 🎉');
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : 'Anmeldung fehlgeschlagen');
                        }
                      }}
                    >
                      {full ? 'Auf Warteliste' : 'Team anmelden'}
                    </Button>
                  </CardBody>
                </Card>
              </motion.div>
            );
          })
        )}
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Turnier erstellen"
        footer={<Button fullWidth size="lg" loading={create.isPending} onClick={handleCreate}>Turnier veröffentlichen</Button>}
      >
        <div className="space-y-4 pb-2">
          <Field label="Titel"><Input placeholder="U15 Sommercup 2026" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Datum"><Input type="date" value={form.tournament_date} onChange={(e) => setForm({ ...form, tournament_date: e.target.value })} /></Field>
            <Field label="Max. Teams"><Input inputMode="numeric" value={form.max_teams} onChange={(e) => setForm({ ...form, max_teams: e.target.value })} /></Field>
          </div>
          <Field label="Ort"><Input placeholder="Sportpark Grünwald" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Adresse"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Startgeld (€)"><Input inputMode="decimal" placeholder="50" value={form.entry_fee} onChange={(e) => setForm({ ...form, entry_fee: e.target.value })} /></Field>
          <div>
            <span className="mb-2 block text-sm font-semibold text-ink-800">Jahrgänge</span>
            <div className="flex flex-wrap gap-2">
              {JAHRGAENGE.slice(0, 10).map((j) => (
                <Chip key={j} active={jahrgaenge.has(j)} onClick={() => toggleJg(j)}>{j}</Chip>
              ))}
            </div>
          </div>
          <Field label="Beschreibung"><Textarea placeholder="Modus, Zeitplan, Verpflegung…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
      </Sheet>
    </div>
  );
}
