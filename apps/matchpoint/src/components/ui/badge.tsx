import { cn } from '@/lib/utils';
import type { RequestStatus, MatchStatus, ApplicationStatus } from '@/types';

type Tone = 'brand' | 'grey' | 'amber' | 'red' | 'green' | 'blue';

const tones: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700',
  green: 'bg-brand-50 text-brand-700',
  grey: 'bg-ink-100 text-ink-600',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-600',
  blue: 'bg-blue-50 text-blue-700',
};

export function Badge({
  tone = 'grey',
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const requestTone: Record<RequestStatus, { tone: Tone; label: string }> = {
  offen: { tone: 'green', label: 'Offen' },
  bestaetigt: { tone: 'blue', label: 'Bestätigt' },
  geschlossen: { tone: 'grey', label: 'Geschlossen' },
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const { tone, label } = requestTone[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const matchTone: Record<MatchStatus, { tone: Tone; label: string }> = {
  bestaetigt: { tone: 'green', label: 'Bestätigt' },
  abgesagt: { tone: 'red', label: 'Abgesagt' },
  gespielt: { tone: 'grey', label: 'Gespielt' },
};

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const { tone, label } = matchTone[status];
  return <Badge tone={tone}>{label}</Badge>;
}

const appTone: Record<ApplicationStatus, { tone: Tone; label: string }> = {
  pending: { tone: 'amber', label: 'Offen' },
  accepted: { tone: 'green', label: 'Bestätigt' },
  rejected: { tone: 'grey', label: 'Abgelehnt' },
  withdrawn: { tone: 'grey', label: 'Zurückgezogen' },
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const { tone, label } = appTone[status];
  return <Badge tone={tone}>{label}</Badge>;
}
