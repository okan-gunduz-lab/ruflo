'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import type { Player, PlayerPosition } from '@/types';

const POSITIONS: { value: PlayerPosition; label: string }[] = [
  { value: 'TW', label: 'Torwart' },
  { value: 'ABW', label: 'Abwehr' },
  { value: 'MF', label: 'Mittelfeld' },
  { value: 'ST', label: 'Sturm' },
];

interface FormValues {
  first_name: string;
  last_name: string;
  number: string;
  position: string;
  birth_year: string;
  phone: string;
  parent_contact: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  player?: Player | null;
  onSave: (values: Partial<Player>) => Promise<void>;
  saving: boolean;
}

export function PlayerSheet({ open, onClose, player, onSave, saving }: Props) {
  const { register, handleSubmit, reset } = useForm<FormValues>();

  useEffect(() => {
    reset({
      first_name: player?.first_name ?? '',
      last_name: player?.last_name ?? '',
      number: player?.number?.toString() ?? '',
      position: player?.position ?? '',
      birth_year: player?.birth_year?.toString() ?? '',
      phone: player?.phone ?? '',
      parent_contact: player?.parent_contact ?? '',
    });
  }, [player, open, reset]);

  async function submit(v: FormValues) {
    await onSave({
      ...(player?.id ? { id: player.id } : {}),
      first_name: v.first_name,
      last_name: v.last_name,
      number: v.number ? parseInt(v.number, 10) : null,
      position: (v.position || null) as PlayerPosition | null,
      birth_year: v.birth_year ? parseInt(v.birth_year, 10) : null,
      phone: v.phone || null,
      parent_contact: v.parent_contact || null,
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={player ? 'Spieler bearbeiten' : 'Spieler hinzufügen'}
      footer={
        <Button fullWidth size="lg" loading={saving} onClick={handleSubmit(submit)}>
          Speichern
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vorname">
            <Input placeholder="Max" {...register('first_name', { required: true })} />
          </Field>
          <Field label="Nachname">
            <Input placeholder="Müller" {...register('last_name', { required: true })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Rückennummer">
            <Input inputMode="numeric" placeholder="10" {...register('number')} />
          </Field>
          <Field label="Position">
            <Select {...register('position')}>
              <option value="">–</option>
              {POSITIONS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Geburtsjahr">
          <Input inputMode="numeric" placeholder="2011" {...register('birth_year')} />
        </Field>
        <Field label="Telefonnummer" hint="Optional">
          <Input type="tel" placeholder="0170 1234567" {...register('phone')} />
        </Field>
        <Field label="Elternkontakt" hint="Optional — Telefon/E-Mail">
          <Input placeholder="Mama Müller · 0170…" {...register('parent_contact')} />
        </Field>
      </div>
    </Sheet>
  );
}
