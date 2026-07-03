'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Notification } from '@/types';

export function useNotifications() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: async (): Promise<Notification[]> => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as Notification[];
    },
  });

  // Realtime — refetch on any change to my notifications
  useEffect(() => {
    const channel = supabase
      .channel('notifications-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          qc.invalidateQueries({ queryKey: ['notifications'] });
          qc.invalidateQueries({ queryKey: ['unread-counts'] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, qc]);

  return query;
}

/** Small realtime counter used by the bottom nav + dashboard bell. */
export function useUnreadCounts() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['unread-counts'],
    queryFn: async () => {
      const { data: notifs } = await supabase
        .from('notifications')
        .select('id, type, read')
        .eq('read', false);
      const list = notifs ?? [];
      return {
        total: list.length,
        messages: list.filter((n) => n.type === 'message_received').length,
      };
    },
    refetchInterval: 60_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel('unread-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => qc.invalidateQueries({ queryKey: ['unread-counts'] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, qc]);

  return data ?? { total: 0, messages: 0 };
}

export function useMarkAllRead() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['unread-counts'] });
    },
  });
}

export function useMarkRead() {
  const supabase = getSupabaseBrowserClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['unread-counts'] });
    },
  });
}
