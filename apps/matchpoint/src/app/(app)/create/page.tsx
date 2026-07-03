'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Segmented, Chip } from '@/components/ui/segmented';
import { matchRequestSchema, type MatchRequestInput } from '@/lib/validations';
import { JAHRGAENGE, LIGEN, HOME_AWAY, SURFACES, RADIUS_OPTIONS } from '@/lib/constants';
import { useCreateRequest } from '@/features/requests/hooks';
import { useProfile } from '@/hooks/use-session';
import { useMyClubAndTeam, useSubscription } from '@/features/profile/hooks';
import { useMyRequests } from '@/features/requests/hooks';
import { useToast } from '@/stores/ui-store';
import { FREE_OPEN_REQUEST_LIMIT } from '@/lib/constants';

export default function CreatePage() {
  const router = useRouter();
  const toast = useToast();
  const { data: profile } = useProfile();
  const { data: ct } = useMyClubAndTeam();
  const { data: sub } = useSubscription();
  const create = useCreateRequest();
  const myRequests = useMyRequests();

  const openCount = (myRequests.data ?? []).filter((r) => r.status === 'offen').length;
  const isFree = (sub?.tier ?? 'free') === 'free';
  const limitReached = isFree && openCount >= FREE_OPEN_REQUEST_LIMIT;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MatchRequestInput>({
    resolver: zodResolver(matchRequestSchema),
    defaultValues: { home_away: 'egal', radius_km: 30 },
  });

  // Pre-fill from the coach's team + location
  useEffect(() => {
    if (ct?.team) {
      setValue('jahrgang', ct.team.jahrgang);
      if (ct.team.liga) setValue('liga', ct.team.liga);
    }
    if (profile) {
      if (profile.plz) setValue('plz', profile.plz);
      if (profile.bundesland) setValue('bundesland', profile.bundesland);
    }
  }, [ct, profile, setValue]);

  const surface = watch('surface');
  const radius = watch('radius_km');

  async function onSubmit(values: MatchRequestInput) {
    try {
      const res = await create.mutateAsync(values);
      toast.success('Gesuch veröffentlicht! 🎉');
      router.replace(`/requests/${res.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erstellen fehlgeschlagen');
    }
  }

  return (
    <div>
      <Header large title="Gesuch erstellen" subtitle="In 20 Sekunden zum passenden Gegner" back />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 px-4 pb-6">
        {limitReached && (
          <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
            <p className="font-bold">Free-Limit erreicht</p>
            <p className="mt-1">
              Du hast {FREE_OPEN_REQUEST_LIMIT} offene Gesuche. Upgrade auf Premium für unbegrenzte Gesuche.
            </p>
            <Button size="sm" className="mt-3" onClick={() => router.push('/profile/subscription')} type="button">
              Premium ansehen
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Datum" error={errors.match_date?.message}>
            <Input type="date" min={new Date().toISOString().slice(0, 10)} invalid={!!errors.match_date} {...register('match_date')} />
          </Field>
          <Field label="Uhrzeit">
            <Input type="time" {...register('kickoff_time')} />
          </Field>
        </div>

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
              <option value="">Egal</option>
              {LIGEN.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Wir spielen…</span>
          <Controller
            control={control}
            name="home_away"
            render={({ field }) => (
              <Segmented options={HOME_AWAY} value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Platzart</span>
          <div className="flex flex-wrap gap-2">
            {SURFACES.map((s) => (
              <Chip
                key={s.value}
                active={surface === s.value}
                onClick={() => setValue('surface', surface === s.value ? undefined : s.value)}
              >
                {s.emoji} {s.label}
              </Chip>
            ))}
          </div>
        </div>

        <Field label="Adresse / Sportplatz">
          <Input placeholder="Sportpark am Wald, Grünwald" {...register('address')} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="PLZ" error={errors.plz?.message}>
            <Input inputMode="numeric" placeholder="82031" invalid={!!errors.plz} {...register('plz')} />
          </Field>
          <Field label={`Umkreis · ${radius ?? 30} km`}>
            <Select {...register('radius_km')}>
              {RADIUS_OPTIONS.map((r) => (
                <option key={r} value={r}>{r} km</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Beschreibung" error={errors.description?.message} hint="Optional — z.B. Bewirtung, Duschen, Wunschzeit">
          <Textarea placeholder="Wir freuen uns auf ein faires Testspiel…" {...register('description')} />
        </Field>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting} disabled={limitReached}>
          Gesuch veröffentlichen
        </Button>
      </form>
    </div>
  );
}
