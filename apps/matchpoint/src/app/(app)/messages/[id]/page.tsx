'use client';

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { ChatThread } from '@/features/chat/components/chat-thread';
import { useMessages, useSendMessage } from '@/features/chat/hooks';
import { useMatch } from '@/features/matches/hooks';
import { useProfile } from '@/hooks/use-session';

export default function OpponentChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: me } = useProfile();
  const { data: match } = useMatch(id);
  const messages = useMessages(id);
  const send = useSendMessage(id);

  const iAmHome = me?.id === match?.home_coach_id;
  const opponent = iAmHome ? match?.away_coach : match?.home_coach;

  return (
    <div className="pb-0">
      <Header title={opponent?.name ?? 'Chat'} subtitle="Gegner-Trainer" back />
      <ChatThread
        loading={messages.isLoading}
        messages={(messages.data ?? []).map((m) => ({
          id: m.id,
          body: m.body,
          created_at: m.created_at,
          mine: m.sender_id === me?.id,
        }))}
        onSend={async (body) => {
          await send.mutateAsync(body);
        }}
        emptyHint="Klärt Details zum Testspiel direkt hier."
      />
    </div>
  );
}
