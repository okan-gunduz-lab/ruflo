import { BrandMark } from '@/features/auth/components/brand-mark';

export default function OfflinePage() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <BrandMark />
      <p className="mt-8 text-lg font-bold text-ink-900">Keine Verbindung</p>
      <p className="mt-1 text-sm text-ink-500">
        Du bist offline. Sobald du wieder online bist, geht’s weiter.
      </p>
    </div>
  );
}
