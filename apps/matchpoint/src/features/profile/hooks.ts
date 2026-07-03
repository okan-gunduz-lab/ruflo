'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type { Club, Team, Subscription } from '@/types';
import type { ProfileInput } from '@/lib/validations';

export function useMyClubAndTeam() {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  return useQuery({
    queryKey: ['profile', 'club-team', me?.club_id, me?.team_id],
    queryFn: async () => {
      const [clubRes, teamRes] = await Promise.all([
        me?.club_id
          ? supabase.from('clubs').select('*').eq('id', me.club_id).single()
          : Promise.resolve({ data: null, error: null }),
        me?.team_id
          ? supabase.from('teams').select('*').eq('id', me.team_id).single()
          : Promise.resolve({ data: null, error: null }),
      ]);
      return {
        club: (clubRes.data ?? null) as Club | null,
        team: (teamRes.data ?? null) as Team | null,
      };
    },
    enabled: !!me,
  });
}

export function useSubscription() {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  return useQuery({
    queryKey: ['subscription'],
    queryFn: async (): Promise<Subscription | null> => {
      const { data } = await supabase.from('subscriptions').select('*').eq('user_id', me!.id).single();
      return (data ?? null) as Subscription | null;
    },
    enabled: !!me?.id,
  });
}

/**
 * Upsert profile + club + team from the onboarding / edit form.
 * Creates a club and team if the coach doesn't have one yet.
 */
export function useSaveProfile() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();

  return useMutation({
    mutationFn: async (input: ProfileInput) => {
      if (!me) throw new Error('Nicht angemeldet');

      // 1. Club — update existing or create new
      let clubId = me.club_id;
      const clubPayload = {
        name: input.club_name,
        plz: input.plz || null,
        bundesland: input.bundesland || null,
        city: input.region || null,
        created_by: me.id,
      };
      if (clubId) {
        await supabase.from('clubs').update(clubPayload).eq('id', clubId);
      } else {
        const { data, error } = await supabase.from('clubs').insert(clubPayload).select('id').single();
        if (error) throw error;
        clubId = data.id;
      }

      // 2. Team — update existing or create new
      let teamId = me.team_id;
      const teamPayload = {
        club_id: clubId!,
        name: input.team_name,
        jahrgang: input.jahrgang,
        liga: input.liga || null,
        leistungsniveau: input.leistungsniveau || null,
        home_stadium: input.home_stadium || null,
        surfaces: input.surfaces,
        created_by: me.id,
      };
      if (teamId) {
        await supabase.from('teams').update(teamPayload).eq('id', teamId);
      } else {
        const { data, error } = await supabase.from('teams').insert(teamPayload).select('id').single();
        if (error) throw error;
        teamId = data.id;
      }

      // 3. Profile
      const { error } = await supabase
        .from('profiles')
        .update({
          name: input.name,
          phone: input.phone || null,
          club_id: clubId,
          team_id: teamId,
          region: input.region || null,
          plz: input.plz || null,
          bundesland: input.bundesland || null,
          onboarded: true,
        })
        .eq('id', me.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useSignOut() {
  const supabase = getSupabaseBrowserClient();
  return useMutation({
    mutationFn: async () => {
      await supabase.auth.signOut();
    },
  });
}
