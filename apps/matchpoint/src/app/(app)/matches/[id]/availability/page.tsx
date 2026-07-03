'use client';

import { use, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ClipboardDocumentListIcon,
  LinkIcon,
  PaperAirplaneIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Chip } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { usePlayers, useAvailability, useCreateAvailabilityRequest } from '@/features/team/hooks';
import { useProfile } from '@/hooks/use-session';
import { useToast } from '@/stores/ui-store';
import type { AvailabilityAnswer } from '@/types';

const STATUS_META: Record<AvailabilityAnswer, { label: string; dot: string; text: string }> = {
  dabei: { label: 'Dabei', dot: 'bg-brand-500', text: 'text-brand-700' },
  nicht_dabei: { label: 'Nicht dabei', dot: 'bg-red-500', text: 'text-red-600' },
  vielleicht: { label: 'Vielleicht', dot: 'bg-amber-400', text: 'text-amber-600' },
  offen: { label: 'Offen', dot: 'bg-ink-300', text: 'text-ink-400' },
};

export default function AvailabilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useToast();
  const { data: me } = useProfile();
  const players = usePlayers(me?.team_id);
  const availability = useAvailability(id);
  const createReq = useCreateAvailabilityRequest(id, me?.team_id ?? '');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [info, setInfo] = useState({ message: '', meeting_point: '', meeting_time: '', kit_color: '', bring_along: '', cabin_info: '' });

  const activePlayers = (players.data ?? []).filter((p) => p.active);
  const answers = availability.data?.answers ?? [];
  const request = availability.data?.request;

  const counts = {
    total: answers.length,
    dabei: answers.filter((a) => a.status === 'dabei').length,
    nicht_dabei: answers.filter((a) => a.status === 'nicht_dabei').length,
    vielleicht: answers.filter((a) => a.status === 'vielleicht').length,
    offen: answers.filter((a) => a.status === 'offen').length,
  };

  function toggle(pid: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(pid) ? next.delete(pid) : next.add(pid);
      return next;
    });
  }
  function selectAll() {
    setSelected(new Set(activePlayers.map((p) => p.id)));
  }

  async function handleCreate() {
    if (selected.size === 0) {
      toast.error('Bitte Spieler auswählen');
      return;
    }
    try {
      await createReq.mutateAsync({ playerIds: [...selected], info });
      toast.success('Abfrage erstellt! Teile die Links mit deinen Spielern.');
      setSheetOpen(false);
      setSelected(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  async function copyLink(token: string, name: string) {
    const url = `${window.location.origin}/spieler/${token}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Spielerabfrage', text: `Hi ${name}, bist du dabei?`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link kopiert');
      }
    } catch {
      /* user cancelled share */
    }
  }

  return (
    <div>
      <Header
        large
        title="Spielerabfrage"
        subtitle={request ? `${counts.dabei} von ${counts.total} dabei` : 'Wer ist beim Spiel dabei?'}
        back
      />

      <div className="space-y-5 px-4 pb-4">
        {availability.isLoading ? (
          <Skeleton className="h-40 rounded-3xl" />
        ) : !request ? (
          <>
            {activePlayers.length === 0 ? (
              <EmptyState
                icon={<ClipboardDocumentListIcon className="h-8 w-8" />}
                title="Kein Kader vorhanden"
                description="Lege zuerst deinen Kader an, um eine Verfügbarkeitsabfrage zu starten."
                action={<Button onClick={() => (window.location.href = '/squad')}>Zum Kader</Button>}
              />
            ) : (
              <EmptyState
                icon={<ClipboardDocumentListIcon className="h-8 w-8" />}
                title="Noch keine Abfrage"
                description="Frage deine Spieler an — jeder bekommt einen Link und antwortet ohne Login."
                action={
                  <Button onClick={() => setSheetOpen(true)}>
                    <PaperAirplaneIcon className="h-5 w-5" /> Spieler anfragen
                  </Button>
                }
              />
            )}
          </>
        ) : (
          <>
            {/* Summary */}
            <div className="grid grid-cols-4 gap-2">
              {(['dabei', 'nicht_dabei', 'vielleicht', 'offen'] as AvailabilityAnswer[]).map((s) => (
                <Card key={s}>
                  <CardBody className="px-1 py-3 text-center">
                    <p className={`text-2xl font-extrabold ${STATUS_META[s].text}`}>{counts[s]}</p>
                    <p className="mt-0.5 text-[10px] font-semibold leading-tight text-ink-500">
                      {STATUS_META[s].label}
                    </p>
                  </CardBody>
                </Card>
              ))}
            </div>

            {/* Spielinfos */}
            {(request.meeting_point || request.meeting_time || request.kit_color || request.bring_along || request.cabin_info) && (
              <Card>
                <CardBody className="space-y-1.5 text-sm">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400">Spielinfos</h3>
                  {request.meeting_time && <p><b>Treffpunkt-Zeit:</b> {request.meeting_time.slice(0, 5)} Uhr</p>}
                  {request.meeting_point && <p><b>Treffpunkt:</b> {request.meeting_point}</p>}
                  {request.kit_color && <p><b>Trikot:</b> {request.kit_color}</p>}
                  {request.bring_along && <p><b>Mitbringen:</b> {request.bring_along}</p>}
                  {request.cabin_info && <p><b>Kabine:</b> {request.cabin_info}</p>}
                </CardBody>
              </Card>
            )}

            {/* Player answers */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink-900">Spieler ({counts.total})</h3>
                <button className="text-sm font-semibold text-brand-600" onClick={() => setSheetOpen(true)}>
                  Weitere anfragen
                </button>
              </div>
              {answers.map((a) => {
                const meta = STATUS_META[a.status];
                return (
                  <Card key={a.id}>
                    <CardBody className="flex items-center gap-3 py-3">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${meta.dot}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink-900">
                          {a.player?.number ? `#${a.player.number} ` : ''}
                          {a.player?.first_name} {a.player?.last_name}
                        </p>
                        <p className={`text-xs font-medium ${meta.text}`}>
                          {meta.label}
                          {a.comment ? ` · „${a.comment}“` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => copyLink(a.token, a.player?.first_name ?? '')}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-100 text-ink-600"
                        aria-label="Link teilen"
                      >
                        <LinkIcon className="h-4 w-4" />
                      </button>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Create request sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Spieler anfragen"
        footer={
          <Button fullWidth size="lg" loading={createReq.isPending} onClick={handleCreate}>
            {selected.size > 0 ? `${selected.size} Spieler anfragen` : 'Spieler anfragen'}
          </Button>
        }
      >
        <div className="space-y-5 pb-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink-800">Spieler auswählen</span>
              <button className="text-sm font-semibold text-brand-600" onClick={selectAll}>
                Alle
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {activePlayers.map((p) => (
                <Chip key={p.id} active={selected.has(p.id)} onClick={() => toggle(p.id)}>
                  {selected.has(p.id) && <CheckIcon className="mr-1 inline h-3.5 w-3.5" />}
                  {p.first_name} {p.last_name[0]}.
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-ink-400">Spielinfos (optional)</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Treffpunkt-Zeit">
                <Input type="time" value={info.meeting_time} onChange={(e) => setInfo({ ...info, meeting_time: e.target.value })} />
              </Field>
              <Field label="Trikotfarbe">
                <Input placeholder="Grün" value={info.kit_color} onChange={(e) => setInfo({ ...info, kit_color: e.target.value })} />
              </Field>
            </div>
            <Field label="Treffpunkt">
              <Input placeholder="Parkplatz Sportheim" value={info.meeting_point} onChange={(e) => setInfo({ ...info, meeting_point: e.target.value })} />
            </Field>
            <Field label="Mitbringen">
              <Input placeholder="Schienbeinschoner, beide Trikots" value={info.bring_along} onChange={(e) => setInfo({ ...info, bring_along: e.target.value })} />
            </Field>
            <Field label="Kabineninfo">
              <Input placeholder="Kabine 3" value={info.cabin_info} onChange={(e) => setInfo({ ...info, cabin_info: e.target.value })} />
            </Field>
            <Field label="Nachricht">
              <Textarea placeholder="Kurze Info an alle Spieler…" value={info.message} onChange={(e) => setInfo({ ...info, message: e.target.value })} />
            </Field>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
