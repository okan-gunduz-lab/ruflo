'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type {
  Player,
  AvailabilityRequest,
  AvailabilityAnswerWithPlayer,
  MatchLineup,
  MatchEvent,
  TeamMessage,
  PlayerStatistics,
  FormationType,
  EventType,
  AvailabilityAnswer,
} from '@/types';

/* ── Squad (Kader) ─────────────────────────────────────────── */

export function usePlayers(teamId: string | null | undefined) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['players', teamId],
    queryFn: async (): Promise<Player[]> => {
      const { data, error } = await supabase
        .from('players')
        .select('*')
        .eq('team_id', teamId!)
        .order('number', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as Player[];
    },
    enabled: !!teamId,
  });
}

export function useSavePlayer() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async (player: Partial<Player> & { team_id: string }) => {
      if (!me) throw new Error('Nicht angemeldet');
      const payload = { ...player, coach_id: me.id };
      if (player.id) {
        const { error } = await supabase.from('players').update(payload).eq('id', player.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('players').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['players'] }),
  });
}

export function useDeletePlayer() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('players').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['players'] }),
  });
}

/* ── Availability (Spielerabfrage) ─────────────────────────── */

export function useAvailability(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['availability', matchId],
    queryFn: async () => {
      const { data: req } = await supabase
        .from('player_availability_requests')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!req) return { request: null as AvailabilityRequest | null, answers: [] as AvailabilityAnswerWithPlayer[] };

      const { data: answers } = await supabase
        .from('player_availability_answers')
        .select('*, player:players(id,first_name,last_name,number,position)')
        .eq('request_id', req.id);
      return {
        request: req as AvailabilityRequest,
        answers: (answers ?? []) as unknown as AvailabilityAnswerWithPlayer[],
      };
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`availability-${matchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_availability_answers' },
        () => qc.invalidateQueries({ queryKey: ['availability', matchId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, matchId, qc]);

  return query;
}

export function useCreateAvailabilityRequest(matchId: string, teamId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({
      playerIds,
      info,
    }: {
      playerIds: string[];
      info: Partial<Pick<AvailabilityRequest, 'message' | 'meeting_point' | 'meeting_time' | 'kit_color' | 'bring_along' | 'cabin_info'>>;
    }) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { data: req, error } = await supabase
        .from('player_availability_requests')
        .insert({
          match_id: matchId,
          team_id: teamId,
          created_by: me.id,
          message: info.message || null,
          meeting_point: info.meeting_point || null,
          meeting_time: info.meeting_time || null,
          kit_color: info.kit_color || null,
          bring_along: info.bring_along || null,
          cabin_info: info.cabin_info || null,
        })
        .select('id')
        .single();
      if (error) throw error;

      const { error: rpcError } = await supabase.rpc('create_availability_answers', {
        p_request_id: req.id,
        p_player_ids: playerIds,
      });
      if (rpcError) throw rpcError;
      return req.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['availability', matchId] }),
  });
}

/* ── Lineup (Aufstellung) ──────────────────────────────────── */

export function useLineup(matchId: string, teamId: string | null | undefined) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['lineup', matchId, teamId],
    queryFn: async (): Promise<MatchLineup | null> => {
      const { data } = await supabase
        .from('match_lineups')
        .select('*')
        .eq('match_id', matchId)
        .eq('team_id', teamId!)
        .maybeSingle();
      return (data ?? null) as MatchLineup | null;
    },
    enabled: !!teamId,
  });
}

export function useSaveLineup(matchId: string, teamId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({ formation, starters, substitutes }: { formation: FormationType; starters: string[]; substitutes: string[] }) => {
      const { error } = await supabase.from('match_lineups').upsert(
        { match_id: matchId, team_id: teamId, formation, starters, substitutes, created_by: me?.id, updated_at: new Date().toISOString() },
        { onConflict: 'match_id,team_id' },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lineup', matchId] }),
  });
}

/* ── Statistics (Ergebnis + Events) ────────────────────────── */

export function useMatchEvents(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['match-events', matchId],
    queryFn: async (): Promise<MatchEvent[]> => {
      const { data, error } = await supabase
        .from('match_events')
        .select('*')
        .eq('match_id', matchId)
        .order('minute', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as MatchEvent[];
    },
  });
}

export function useAddEvent(matchId: string, teamId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({ playerId, type, minute }: { playerId: string | null; type: EventType; minute: number | null }) => {
      const { error } = await supabase.from('match_events').insert({
        match_id: matchId,
        team_id: teamId,
        player_id: playerId,
        type,
        minute,
        created_by: me?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['match-events', matchId] }),
  });
}

export function useDeleteEvent(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('match_events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['match-events', matchId] }),
  });
}

export function useSaveScore(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ home, away }: { home: number; away: number }) => {
      const { error } = await supabase
        .from('matches')
        .update({ home_score: home, away_score: away, status: 'gespielt' })
        .eq('id', matchId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['match', matchId] });
      qc.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}

/* ── Team chat ─────────────────────────────────────────────── */

export function useTeamMessages(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['team-messages', matchId],
    queryFn: async (): Promise<TeamMessage[]> => {
      const { data, error } = await supabase
        .from('team_messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as TeamMessage[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`team-chat-${matchId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'team_messages', filter: `match_id=eq.${matchId}` },
        () => qc.invalidateQueries({ queryKey: ['team-messages', matchId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, matchId, qc]);

  return query;
}

export function useSendTeamMessage(matchId: string, teamId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { error } = await supabase.from('team_messages').insert({
        match_id: matchId,
        team_id: teamId,
        sender_id: me.id,
        sender_name: me.name || 'Trainer',
        body,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team-messages', matchId] }),
  });
}

export function usePlayerStatistics(teamId: string | null | undefined) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['player-stats', teamId],
    queryFn: async (): Promise<PlayerStatistics[]> => {
      const { data, error } = await supabase.from('player_statistics').select('*').eq('team_id', teamId!);
      if (error) throw error;
      return (data ?? []) as PlayerStatistics[];
    },
    enabled: !!teamId,
  });
}
