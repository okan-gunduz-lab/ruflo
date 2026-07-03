'use client';

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { ChatThread } from '@/features/chat/components/chat-thread';
import { useTeamMessages, useSendTeamMessage } from '@/features/team/hooks';
import { useProfile } from '@/hooks/use-session';

export default function TeamChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: me } = useProfile();
  const messages = useTeamMessages(id);
  const send = useSendTeamMessage(id, me?.team_id ?? '');

  return (
    <div className="pb-0">
      <Header title="Teamchat" subtitle="Trainer & Spieler" back />
      <ChatThread
        loading={messages.isLoading}
        showAuthors
        messages={(messages.data ?? []).map((m) => ({
          id: m.id,
          body: m.body,
          created_at: m.created_at,
          mine: !!m.sender_id && m.sender_id === me?.id,
          author: m.sender_name,
        }))}
        onSend={async (body) => {
          await send.mutateAsync(body);
        }}
        emptyHint="Schreibe deinem Team — Spieler antworten über ihren Link."
      />
    </div>
  );
}
