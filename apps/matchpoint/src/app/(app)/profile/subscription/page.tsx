'use client';

import { CheckIcon, SparklesIcon } from '@heroicons/react/24/solid';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useSubscription } from '@/features/profile/hooks';
import { useToast } from '@/stores/ui-store';
import { FREE_OPEN_REQUEST_LIMIT, PREMIUM_PRICE_EUR } from '@/lib/constants';

export default function SubscriptionPage() {
  const { data: sub } = useSubscription();
  const toast = useToast();
  const isPremium = sub?.tier === 'premium';

  const freeFeatures = [`Bis zu ${FREE_OPEN_REQUEST_LIMIT} offene Gesuche`, 'Gegner finden & bestätigen', 'Chat & Teammanagement'];
  const premiumFeatures = ['Unbegrenzte Gesuche', 'Priorität im Matching', 'Erweiterte Statistiken', 'Support bevorzugt'];

  return (
    <div>
      <Header large title="Premium" subtitle="Mehr Testspiele, weniger Aufwand" back />

      <div className="space-y-4 px-4 pb-6">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-white">
            <SparklesIcon className="h-8 w-8" />
            <p className="mt-3 text-3xl font-extrabold">
              {PREMIUM_PRICE_EUR.toFixed(2).replace('.', ',')} €
              <span className="text-base font-semibold opacity-80"> / Monat</span>
            </p>
            <p className="mt-1 text-sm opacity-90">Jederzeit kündbar</p>
          </div>
          <CardBody className="space-y-3">
            {premiumFeatures.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50">
                  <CheckIcon className="h-4 w-4 text-brand-600" />
                </span>
                <span className="text-sm font-medium text-ink-800">{f}</span>
              </div>
            ))}
            <Button
              fullWidth
              size="lg"
              disabled={isPremium}
              onClick={() => toast.info('Stripe-Checkout ist vorbereitet — Zahlung folgt in Kürze.')}
            >
              {isPremium ? 'Premium aktiv ✓' : 'Premium aktivieren'}
            </Button>
            <p className="text-center text-xs text-ink-400">
              Zahlungsabwicklung über Stripe (vorbereitet). Aktuell keine Abrechnung.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3">
            <p className="text-sm font-bold uppercase tracking-wide text-ink-400">Free</p>
            {freeFeatures.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink-100">
                  <CheckIcon className="h-4 w-4 text-ink-500" />
                </span>
                <span className="text-sm font-medium text-ink-700">{f}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
