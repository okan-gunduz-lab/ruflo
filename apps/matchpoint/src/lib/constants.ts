import type { SurfaceType, HomeAway } from '@/types';

export const SURFACES: { value: SurfaceType; label: string; emoji: string }[] = [
  { value: 'rasen', label: 'Rasen', emoji: '🌱' },
  { value: 'kunstrasen', label: 'Kunstrasen', emoji: '🟩' },
  { value: 'halle', label: 'Halle', emoji: '🏟️' },
];

export const HOME_AWAY: { value: HomeAway; label: string }[] = [
  { value: 'heim', label: 'Heim' },
  { value: 'auswaerts', label: 'Auswärts' },
  { value: 'egal', label: 'Egal' },
];

export const JAHRGAENGE: string[] = [
  'Herren',
  'A-Jugend',
  'B-Jugend',
  'C-Jugend',
  'D-Jugend',
  'E-Jugend',
  'F-Jugend',
  ...Array.from({ length: 15 }, (_, i) => String(2020 - i)), // 2020 … 2006
];

export const LIGEN: string[] = [
  'Kreisklasse',
  'Kreisliga',
  'Kreisliga A',
  'Kreisliga B',
  'Bezirksliga',
  'Landesliga',
  'Verbandsliga',
  'Oberliga',
  'Regionalliga',
];

export const LEISTUNGSNIVEAUS: { value: string; label: string }[] = [
  { value: 'niedrig', label: 'Niedrig' },
  { value: 'mittel', label: 'Mittel' },
  { value: 'hoch', label: 'Hoch' },
];

export const BUNDESLAENDER: string[] = [
  'Baden-Württemberg',
  'Bayern',
  'Berlin',
  'Brandenburg',
  'Bremen',
  'Hamburg',
  'Hessen',
  'Mecklenburg-Vorpommern',
  'Niedersachsen',
  'Nordrhein-Westfalen',
  'Rheinland-Pfalz',
  'Saarland',
  'Sachsen',
  'Sachsen-Anhalt',
  'Schleswig-Holstein',
  'Thüringen',
];

export const RADIUS_OPTIONS = [10, 20, 30, 50, 75, 100] as const;

export const FREE_OPEN_REQUEST_LIMIT = 3;
export const PREMIUM_PRICE_EUR = 4.99;

export const RATING_CRITERIA = [
  { key: 'fairness', label: 'Fairness' },
  { key: 'communication', label: 'Kommunikation' },
  { key: 'punctuality', label: 'Pünktlichkeit' },
  { key: 'pitch_quality', label: 'Platzqualität' },
] as const;
