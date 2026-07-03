'use client';

import { motion } from 'framer-motion';
import { CalendarDaysIcon, ClockIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { Card, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { MatchStatusBadge } from '@/components/ui/badge';
import { formatDateShort, formatTime } from '@/lib/utils';
import type { MatchWithRelations } from '@/types';

export function MatchCard({ match, onClick }: { match: MatchWithRelations; onClick?: () => void }) {
  const home = match.home_team?.name ?? match.home_coach?.name ?? 'Heim';
  const away = match.away_team?.name ?? match.away_coach?.name ?? 'Gast';

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Card interactive={!!onClick} onClick={onClick}>
        <CardBody className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
              <CalendarDaysIcon className="h-4 w-4 text-brand-500" />
              {formatDateShort(match.match_date)}
              {match.kickoff_time && (
                <>
                  <ClockIcon className="ml-1 h-4 w-4 text-brand-500" />
                  {formatTime(match.kickoff_time)}
                </>
              )}
            </span>
            <MatchStatusBadge status={match.status} />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex flex-1 flex-col items-center gap-1.5 text-center">
              <Avatar name={home} size="md" />
              <span className="line-clamp-1 text-xs font-semibold text-ink-700">{home}</span>
            </div>
            <span className="text-sm font-black text-ink-300">VS</span>
            <div className="flex flex-1 flex-col items-center gap-1.5 text-center">
              <Avatar name={away} size="md" />
              <span className="line-clamp-1 text-xs font-semibold text-ink-700">{away}</span>
            </div>
          </div>

          {match.address && (
            <p className="flex items-center justify-center gap-1.5 text-xs text-ink-500">
              <MapPinIcon className="h-4 w-4" />
              {match.address}
            </p>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}
