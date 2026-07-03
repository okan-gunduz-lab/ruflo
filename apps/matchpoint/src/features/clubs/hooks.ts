'use client';

import { useQuery } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Club, Team, Rating, ClubProfile } from '@/types';

export function useClubProfile(clubId: string) {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['club', clubId],
    queryFn: async (): Promise<ClubProfile> => {
      const [clubRes, teamsRes, coachesRes, ratingsRes] = await Promise.all([
        supabase.from('clubs').select('*').eq('id', clubId).single(),
        supabase.from('teams').select('*').eq('club_id', clubId),
        supabase.from('profiles').select('id,name,avatar_url').eq('club_id', clubId),
        supabase.from('ratings').select('*').eq('rated_club_id', clubId),
      ]);
      if (clubRes.error) throw clubRes.error;

      const ratings = (ratingsRes.data ?? []) as Rating[];
      const count = ratings.length;
      const avg = (k: keyof Pick<Rating, 'fairness' | 'communication' | 'punctuality' | 'pitch_quality'>) =>
        count ? ratings.reduce((s, r) => s + r[k], 0) / count : 0;

      const breakdown = count
        ? {
            fairness: avg('fairness'),
            communication: avg('communication'),
            punctuality: avg('punctuality'),
            pitch_quality: avg('pitch_quality'),
          }
        : null;

      const overall = breakdown
        ? (breakdown.fairness + breakdown.communication + breakdown.punctuality + breakdown.pitch_quality) / 4
        : null;

      return {
        ...(clubRes.data as Club),
        teams: (teamsRes.data ?? []) as Team[],
        coaches: (coachesRes.data ?? []) as ClubProfile['coaches'],
        rating_avg: overall,
        rating_count: count,
        ratings_breakdown: breakdown,
      };
    },
  });
}
