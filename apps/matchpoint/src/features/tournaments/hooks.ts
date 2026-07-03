'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type { TournamentWithRelations } from '@/types';
import type { TournamentInput } from '@/lib/validations';

const SELECT = `
  *,
  club:clubs(id,name,logo_url),
  tournament_registrations(count)
`;

export function useTournaments() {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['tournaments'],
    queryFn: async (): Promise<TournamentWithRelations[]> => {
      const { data, error } = await supabase
        .from('tournaments')
        .select(SELECT)
        .gte('tournament_date', new Date().toISOString().slice(0, 10))
        .order('tournament_date', { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => {
        const t = row as unknown as TournamentWithRelations & {
          tournament_registrations?: { count: number }[];
        };
        return {
          ...t,
          registration_count: t.tournament_registrations?.[0]?.count ?? 0,
        };
      });
    },
  });
}

export function useCreateTournament() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async (input: TournamentInput) => {
      if (!me?.club_id) throw new Error('Bitte zuerst Verein im Profil anlegen');
      const { error } = await supabase.from('tournaments').insert({
        club_id: me.club_id,
        created_by: me.id,
        title: input.title,
        tournament_date: input.tournament_date,
        location: input.location || null,
        address: input.address || null,
        entry_fee: input.entry_fee,
        jahrgaenge: input.jahrgaenge,
        max_teams: input.max_teams,
        description: input.description || null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tournaments'] }),
  });
}

export function useRegisterTournament() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({ tournamentId, maxTeams, currentCount }: { tournamentId: string; maxTeams: number; currentCount: number }) => {
      if (!me) throw new Error('Nicht angemeldet');
      const status = currentCount >= maxTeams ? 'waitlisted' : 'registered';
      const { error } = await supabase.from('tournament_registrations').insert({
        tournament_id: tournamentId,
        team_id: me.team_id,
        club_id: me.club_id,
        coach_id: me.id,
        status,
      });
      if (error) throw error;
      return status;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tournaments'] }),
  });
}
