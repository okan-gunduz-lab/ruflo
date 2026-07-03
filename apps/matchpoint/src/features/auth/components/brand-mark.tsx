import { MapPinIcon } from '@heroicons/react/24/solid';

export function BrandMark({ tagline = true }: { tagline?: boolean }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-500/30">
        <MapPinIcon className="h-9 w-9 text-white" />
      </div>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900">MatchPoint</h1>
      {tagline && <p className="mt-1 text-sm font-medium text-ink-500">Finde Testspiele in Sekunden.</p>}
    </div>
  );
}
