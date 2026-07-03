'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type { Rating } from '@/types';
import type { RatingInput } from '@/lib/validations';

export function useMyRatingForMatch(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  return useQuery({
    queryKey: ['rating', matchId],
    queryFn: async (): Promise<Rating | null> => {
      const { data } = await supabase
        .from('ratings')
        .select('*')
        .eq('match_id', matchId)
        .eq('rater_id', me!.id)
        .maybeSingle();
      return (data ?? null) as Rating | null;
    },
    enabled: !!me?.id,
  });
}

export function useSubmitRating() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({ matchId, ratedClubId, input }: { matchId: string; ratedClubId: string; input: RatingInput }) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { error } = await supabase.from('ratings').insert({
        match_id: matchId,
        rater_id: me.id,
        rated_club_id: ratedClubId,
        fairness: input.fairness,
        communication: input.communication,
        punctuality: input.punctuality,
        pitch_quality: input.pitch_quality,
        comment: input.comment || null,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['rating', vars.matchId] });
      qc.invalidateQueries({ queryKey: ['club', vars.ratedClubId] });
    },
  });
}
