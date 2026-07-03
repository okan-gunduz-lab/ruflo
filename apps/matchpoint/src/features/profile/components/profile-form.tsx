'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { Chip } from '@/components/ui/segmented';
import { profileSchema, type ProfileInput } from '@/lib/validations';
import { SURFACES, JAHRGAENGE, LIGEN, LEISTUNGSNIVEAUS, BUNDESLAENDER } from '@/lib/constants';
import type { SurfaceType } from '@/types';

interface Props {
  defaultValues?: Partial<ProfileInput>;
  submitLabel: string;
  onSubmit: (values: ProfileInput) => Promise<void> | void;
}

export function ProfileForm({ defaultValues, submitLabel, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { surfaces: [], ...defaultValues },
  });

  const surfaces = watch('surfaces') ?? [];
  const toggleSurface = (s: SurfaceType) =>
    setValue(
      'surfaces',
      surfaces.includes(s) ? surfaces.filter((x) => x !== s) : [...surfaces, s],
      { shouldValidate: true },
    );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">Trainer</h3>
        <Field label="Name" error={errors.name?.message}>
          <Input placeholder="Max Mustermann" invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="Telefonnummer" error={errors.phone?.message} hint="Für WhatsApp & Rückfragen">
          <Input type="tel" inputMode="tel" placeholder="0170 1234567" {...register('phone')} />
        </Field>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">Verein & Mannschaft</h3>
        <Field label="Verein" error={errors.club_name?.message}>
          <Input placeholder="SV Grünwald 1907" invalid={!!errors.club_name} {...register('club_name')} />
        </Field>
        <Field label="Mannschaft" error={errors.team_name?.message}>
          <Input placeholder="U15 / Herren II" invalid={!!errors.team_name} {...register('team_name')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Jahrgang" error={errors.jahrgang?.message}>
            <Select invalid={!!errors.jahrgang} {...register('jahrgang')}>
              <option value="">Wählen…</option>
              {JAHRGAENGE.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </Select>
          </Field>
          <Field label="Liga">
            <Select {...register('liga')}>
              <option value="">Wählen…</option>
              {LIGEN.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Leistungsniveau">
          <Select {...register('leistungsniveau')}>
            <option value="">Wählen…</option>
            {LEISTUNGSNIVEAUS.map((l) => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Heimstadion">
          <Input placeholder="Sportpark am Wald" {...register('home_stadium')} />
        </Field>
        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Platzarten</span>
          <div className="flex flex-wrap gap-2">
            {SURFACES.map((s) => (
              <Chip key={s.value} active={surfaces.includes(s.value)} onClick={() => toggleSurface(s.value)}>
                {s.emoji} {s.label}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-ink-400">Standort</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="PLZ" error={errors.plz?.message}>
            <Input inputMode="numeric" placeholder="82031" invalid={!!errors.plz} {...register('plz')} />
          </Field>
          <Field label="Ort / Region">
            <Input placeholder="Grünwald" {...register('region')} />
          </Field>
        </div>
        <Field label="Bundesland">
          <Select {...register('bundesland')}>
            <option value="">Wählen…</option>
            {BUNDESLAENDER.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </Select>
        </Field>
      </section>

      <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
