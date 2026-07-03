'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type { Application } from '@/types';

/** IDs of requests I've already sent interest to (to disable the button). */
export function useMyApplications() {
  const supabase = getSupabaseBrowserClient();
  const { data: me } = useProfile();
  return useQuery({
    queryKey: ['applications', 'mine'],
    queryFn: async (): Promise<Application[]> => {
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('applicant_id', me!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Application[];
    },
    enabled: !!me?.id,
  });
}

/** Send interest ("Interesse senden") — NOT a confirmation. */
export function useSendInterest() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async ({ requestId, message }: { requestId: string; message?: string }) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { error } = await supabase.from('applications').insert({
        request_id: requestId,
        applicant_id: me.id,
        applicant_team_id: me.team_id,
        applicant_club_id: me.club_id,
        message: message || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

/** Withdraw my interest. */
export function useWithdrawInterest() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (applicationId: string) => {
      const { error } = await supabase
        .from('applications')
        .update({ status: 'withdrawn' })
        .eq('id', applicationId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['applications'] }),
  });
}

/**
 * ⭐ Confirm ONE opponent. Calls the atomic confirm_application RPC which:
 *  - accepts this application
 *  - rejects all others
 *  - flips the request to 'bestaetigt'
 *  - creates the match
 *  - notifies everyone
 * Returns the new match id.
 */
export function useConfirmOpponent() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (applicationId: string): Promise<string> => {
      const { data, error } = await supabase.rpc('confirm_application', {
        p_application_id: applicationId,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      qc.invalidateQueries({ queryKey: ['request'] });
      qc.invalidateQueries({ queryKey: ['matches'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
