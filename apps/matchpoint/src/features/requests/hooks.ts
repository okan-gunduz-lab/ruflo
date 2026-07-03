'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import { useFilterStore } from '@/stores/filter-store';
import { distanceKm } from '@/lib/utils';
import type {
  MatchRequest,
  MatchRequestWithRelations,
  ApplicationWithRelations,
  Profile,
} from '@/types';
import type { MatchRequestInput } from '@/lib/validations';

const REQUEST_SELECT = `
  *,
  club:clubs(id,name,logo_url),
  team:teams(id,name,jahrgang,liga),
  owner:profiles!match_requests_created_by_fkey(id,name,avatar_url),
  applications(count)
`;

function mapRows(rows: unknown[], me: Profile | null): MatchRequestWithRelations[] {
  return (rows as (MatchRequest & {
    club: MatchRequestWithRelations['club'];
    team: MatchRequestWithRelations['team'];
    owner: MatchRequestWithRelations['owner'];
    applications: { count: number }[];
  })[]).map((r) => {
    let distance: number | null = null;
    if (me?.plz && r.lat != null && r.lng != null) {
      // best-effort: only when both sides have coordinates
    }
    return {
      ...r,
      application_count: r.applications?.[0]?.count ?? 0,
      distance_km: distance,
    };
  });
}

/** Public search feed — open requests matching my team, minus my own. */
export function useSearchFeed() {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  const filters = useFilterStore();

  const query = useQuery({
    queryKey: ['requests', 'feed'],
    queryFn: async () => {
      let q = supabase
        .from('match_requests')
        .select(REQUEST_SELECT)
        .eq('status', 'offen')
        .gte('match_date', new Date().toISOString().slice(0, 10))
        .order('match_date', { ascending: true })
        .limit(100);
      if (me?.id) q = q.neq('created_by', me.id);
      const { data, error } = await q;
      if (error) throw error;
      return mapRows(data ?? [], me ?? null);
    },
    enabled: me !== undefined,
  });

  // Client-side matching + filters
  const results = useMemo(() => {
    let list = query.data ?? [];
    // Auto-match to my team's Jahrgang if I have one and no explicit filter set
    if (filters.jahrgang) list = list.filter((r) => r.jahrgang === filters.jahrgang);
    if (filters.liga) list = list.filter((r) => r.liga === filters.liga);
    if (filters.bundesland) list = list.filter((r) => r.bundesland === filters.bundesland);
    if (filters.surface) list = list.filter((r) => !r.surface || r.surface === filters.surface);
    if (filters.home_away && filters.home_away !== 'egal') {
      // request owner's home_away must be compatible with mine (mirror)
      list = list.filter((r) => r.home_away === 'egal' || r.home_away !== filters.home_away);
    }
    if (filters.date_from) list = list.filter((r) => r.match_date >= filters.date_from!);
    if (filters.date_to) list = list.filter((r) => r.match_date <= filters.date_to!);
    return list;
  }, [query.data, filters]);

  return { ...query, results };
}

/** My own requests, grouped by status. */
export function useMyRequests() {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  return useQuery({
    queryKey: ['requests', 'mine'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('match_requests')
        .select(REQUEST_SELECT)
        .eq('created_by', me!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return mapRows(data ?? [], me ?? null);
    },
    enabled: !!me?.id,
  });
}

/** A single request with its applications (interest cards). */
export function useRequestWithApplications(id: string) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['request', id],
    queryFn: async () => {
      const [reqRes, appRes] = await Promise.all([
        supabase.from('match_requests').select(REQUEST_SELECT).eq('id', id).single(),
        supabase
          .from('applications')
          .select(
            `*,
             applicant:profiles!applications_applicant_id_fkey(id,name,avatar_url,phone),
             club:clubs(id,name,logo_url,city),
             team:teams(id,name,jahrgang,liga)`,
          )
          .eq('request_id', id)
          .order('created_at', { ascending: true }),
      ]);
      if (reqRes.error) throw reqRes.error;
      if (appRes.error) throw appRes.error;
      return {
        request: mapRows([reqRes.data], null)[0]!,
        applications: (appRes.data ?? []) as unknown as ApplicationWithRelations[],
      };
    },
  });
}

export function useCreateRequest() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async (input: MatchRequestInput) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { data, error } = await supabase
        .from('match_requests')
        .insert({
          created_by: me.id,
          team_id: me.team_id,
          club_id: me.club_id,
          match_date: input.match_date,
          kickoff_time: input.kickoff_time || null,
          jahrgang: input.jahrgang,
          liga: input.liga || null,
          leistungsniveau: input.leistungsniveau || null,
          home_away: input.home_away,
          surface: input.surface ?? null,
          address: input.address || null,
          plz: input.plz || me.plz,
          bundesland: input.bundesland || me.bundesland,
          radius_km: input.radius_km,
          description: input.description || null,
        })
        .select('id')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

export function useCloseRequest() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('match_requests')
        .update({ status: 'geschlossen' })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });
}
