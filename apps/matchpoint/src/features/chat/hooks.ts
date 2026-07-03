'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useProfile } from '@/hooks/use-session';
import type { Message } from '@/types';

export function useMessages(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['messages', matchId],
    queryFn: async (): Promise<Message[]> => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Message[];
    },
  });

  // Realtime — append new messages for this thread
  useEffect(() => {
    const channel = supabase
      .channel(`chat-${matchId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` },
        (payload) => {
          qc.setQueryData<Message[]>(['messages', matchId], (prev = []) => {
            if (prev.some((m) => m.id === (payload.new as Message).id)) return prev;
            return [...prev, payload.new as Message];
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, matchId, qc]);

  return query;
}

export function useSendMessage(matchId: string) {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  const { data: me } = useProfile();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!me) throw new Error('Nicht angemeldet');
      const { error } = await supabase.from('messages').insert({
        match_id: matchId,
        sender_id: me.id,
        body,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['messages', matchId] }),
  });
}
