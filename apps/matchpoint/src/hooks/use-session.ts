'use client';

import { useQuery } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Profile } from '@/types';

/** Current authenticated user's profile (with club/team names resolved). */
export function useProfile() {
  const supabase = getSupabaseBrowserClient();
  return useQuery({
    queryKey: ['profile', 'me'],
    queryFn: async (): Promise<Profile | null> => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (error) throw error;
      return data as Profile;
    },
    staleTime: 60_000,
  });
}
