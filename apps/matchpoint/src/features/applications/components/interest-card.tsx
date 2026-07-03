'use client';

import { motion } from 'framer-motion';
import { MapPinIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { Card, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge, ApplicationStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ApplicationWithRelations } from '@/types';

interface Props {
  application: ApplicationWithRelations;
  canDecide: boolean;
  confirming?: boolean;
  onConfirm: () => void;
  onReject: () => void;
}

/** One interested opponent — the request owner confirms or rejects. */
export function InterestCard({ application, canDecide, confirming, onConfirm, onReject }: Props) {
  const decided = application.status !== 'pending';

  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
      <Card className={decided ? 'opacity-70' : undefined}>
        <CardBody className="space-y-3">
          <div className="flex items-center gap-3">
            <Avatar src={application.club?.logo_url} name={application.club?.name} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink-900">{application.club?.name ?? 'Verein'}</p>
              <p className="truncate text-sm text-ink-500">{application.applicant?.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {application.team?.liga && <Badge tone="grey">{application.team.liga}</Badge>}
                {application.club?.city && (
                  <span className="flex items-center gap-1 text-xs text-ink-400">
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {application.club.city}
                  </span>
                )}
              </div>
            </div>
            {decided && <ApplicationStatusBadge status={application.status} />}
          </div>

          {application.message && (
            <p className="rounded-2xl bg-ink-50 p-3 text-sm text-ink-600">“{application.message}”</p>
          )}

          {canDecide && !decided && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={onReject}>
                Ablehnen
              </Button>
              <Button variant="primary" size="sm" loading={confirming} onClick={onConfirm}>
                Bestätigen
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </motion.div>
  );
}
