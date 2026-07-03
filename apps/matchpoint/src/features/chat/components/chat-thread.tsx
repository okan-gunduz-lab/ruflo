'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid';
import { cn, timeAgo } from '@/lib/utils';

export interface ChatBubble {
  id: string;
  body: string;
  created_at: string;
  mine: boolean;
  author?: string;
}

interface Props {
  messages: ChatBubble[];
  loading?: boolean;
  showAuthors?: boolean;
  onSend: (body: string) => Promise<void>;
  emptyHint?: string;
}

export function ChatThread({ messages, loading, showAuthors, onSend, emptyHint }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function submit() {
    const body = text.trim();
    if (!body) return;
    setText('');
    setSending(true);
    try {
      await onSend(body);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {!loading && messages.length === 0 && (
          <p className="mt-16 text-center text-sm text-ink-400">
            {emptyHint ?? 'Schreibt euch die erste Nachricht.'}
          </p>
        )}
        {messages.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn('flex', m.mine ? 'justify-end' : 'justify-start')}
          >
            <div
              className={cn(
                'max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px]',
                m.mine
                  ? 'rounded-br-md bg-brand-500 text-white'
                  : 'rounded-bl-md bg-white text-ink-900 shadow-sm',
              )}
            >
              {showAuthors && !m.mine && m.author && (
                <p className="mb-0.5 text-xs font-bold text-brand-600">{m.author}</p>
              )}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={cn('mt-0.5 text-[10px]', m.mine ? 'text-white/70' : 'text-ink-400')}>
                {timeAgo(m.created_at)}
              </p>
            </div>
          </motion.div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 mx-auto flex w-full max-w-app items-end gap-2 border-t border-ink-100 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder="Nachricht…"
          className="max-h-32 flex-1 resize-none rounded-2xl border border-ink-200 bg-white px-4 py-2.5 text-[15px] focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
        />
        <button
          onClick={submit}
          disabled={sending || !text.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white disabled:bg-brand-300"
          aria-label="Senden"
        >
          <PaperAirplaneIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
