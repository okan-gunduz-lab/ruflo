'use client';

import { motion } from 'framer-motion';
import {
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { Card, CardBody } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { SURFACES } from '@/lib/constants';
import { formatDateShort, formatTime } from '@/lib/utils';
import type { MatchRequestWithRelations } from '@/types';

interface Props {
  request: MatchRequestWithRelations;
  onClick?: () => void;
  footer?: React.ReactNode;
}

export function RequestCard({ request, onClick, footer }: Props) {
  const surface = SURFACES.find((s) => s.value === request.surface);
  const homeLabel =
    request.home_away === 'heim' ? 'Sucht Auswärtsspiel' :
    request.home_away === 'auswaerts' ? 'Sucht Heimspiel' : 'Heim oder Auswärts';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <Card interactive={!!onClick} onClick={onClick}>
        <CardBody className="space-y-3">
          <div className="flex items-center gap-3">
            <Avatar src={request.club?.logo_url} name={request.club?.name ?? request.owner?.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink-900">{request.club?.name ?? 'Verein'}</p>
              <p className="truncate text-xs text-ink-500">
                {request.team?.name ?? request.jahrgang}
                {request.liga ? ` · ${request.liga}` : ''}
              </p>
            </div>
            <Badge tone="grey">{request.jahrgang}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm text-ink-600">
            <span className="flex items-center gap-1.5">
              <CalendarDaysIcon className="h-4 w-4 text-brand-500" />
              {formatDateShort(request.match_date)}
            </span>
            {request.kickoff_time && (
              <span className="flex items-center gap-1.5">
                <ClockIcon className="h-4 w-4 text-brand-500" />
                {formatTime(request.kickoff_time)} Uhr
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <MapPinIcon className="h-4 w-4 text-brand-500" />
              {request.plz || request.bundesland || 'Umkreis'} · {request.radius_km} km
            </span>
            {surface && (
              <span className="flex items-center gap-1.5">
                <span>{surface.emoji}</span>
                {surface.label}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <Badge tone="brand">{homeLabel}</Badge>
            {(request.application_count ?? 0) > 0 && (
              <span className="flex items-center gap-1 text-xs font-semibold text-ink-500">
                <UsersIcon className="h-4 w-4" />
                {request.application_count} Interessent{request.application_count === 1 ? '' : 'en'}
              </span>
            )}
          </div>

          {request.description && (
            <p className="line-clamp-2 text-sm text-ink-500">{request.description}</p>
          )}

          {footer}
        </CardBody>
      </Card>
    </motion.div>
  );
}
