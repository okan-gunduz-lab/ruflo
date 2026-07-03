'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { MatchWithRelations } from '@/types';

const MATCH_SELECT = `
  *,
  home_coach:profiles!matches_home_coach_id_fkey(*),
  away_coach:profiles!matches_away_coach_id_fkey(*),
  home_team:teams!matches_home_team_id_fkey(*),
  away_team:teams!matches_away_team_id_fkey(*)
`;

export function useMyMatches() {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['matches', 'mine'],
    queryFn: async (): Promise<MatchWithRelations[]> => {
      const { data, error } = await supabase
        .from('matches')
        .select(MATCH_SELECT)
        .order('match_date', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MatchWithRelations[];
    },
  });
}

export function useMatch(id: string) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['match', id],
    queryFn: async (): Promise<MatchWithRelations> => {
      const { data, error } = await supabase.from('matches').select(MATCH_SELECT).eq('id', id).single();
      if (error) throw error;
      const match = data as unknown as MatchWithRelations;
      // resolve clubs for both coaches
      const clubIds = [match.home_coach?.club_id, match.away_coach?.club_id].filter(Boolean) as string[];
      if (clubIds.length) {
        const { data: clubs } = await supabase.from('clubs').select('*').in('id', clubIds);
        match.home_club = clubs?.find((c) => c.id === match.home_coach?.club_id) ?? null;
        match.away_club = clubs?.find((c) => c.id === match.away_coach?.club_id) ?? null;
      }
      return match;
    },
  });
}

export function useCancelMatch() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ matchId, reason }: { matchId: string; reason?: string }) => {
      const { error } = await supabase.rpc('cancel_match', {
        p_match_id: matchId,
        p_reason: reason ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['matches'] });
      qc.invalidateQueries({ queryKey: ['match'] });
    },
  });
}
