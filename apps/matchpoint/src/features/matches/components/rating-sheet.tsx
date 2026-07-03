'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Stars } from '@/components/ui/stars';
import { ratingSchema, type RatingInput } from '@/lib/validations';
import { RATING_CRITERIA } from '@/lib/constants';
import { useSubmitRating } from '@/features/ratings/hooks';
import { useToast } from '@/stores/ui-store';

interface Props {
  open: boolean;
  onClose: () => void;
  matchId: string;
  ratedClubId: string;
  clubName: string;
}

export function RatingSheet({ open, onClose, matchId, ratedClubId, clubName }: Props) {
  const toast = useToast();
  const submit = useSubmitRating();
  const {
    control,
    handleSubmit,
    register,
    reset,
    formState: { isSubmitting },
  } = useForm<RatingInput>({
    resolver: zodResolver(ratingSchema),
    defaultValues: { fairness: 5, communication: 5, punctuality: 5, pitch_quality: 5, comment: '' },
  });

  async function onSubmit(values: RatingInput) {
    try {
      await submit.mutateAsync({ matchId, ratedClubId, input: values });
      toast.success('Bewertung gespeichert. Danke!');
      reset();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fehlgeschlagen');
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${clubName} bewerten`}
      footer={
        <Button fullWidth size="lg" loading={isSubmitting} onClick={handleSubmit(onSubmit)}>
          Bewertung abschicken
        </Button>
      }
    >
      <div className="space-y-5 pb-2">
        {RATING_CRITERIA.map((c) => (
          <div key={c.key} className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-800">{c.label}</span>
            <Controller
              control={control}
              name={c.key}
              render={({ field }) => <Stars value={field.value} onChange={field.onChange} />}
            />
          </div>
        ))}
        <Textarea placeholder="Kommentar (optional)" {...register('comment')} maxLength={400} />
      </div>
    </Sheet>
  );
}
