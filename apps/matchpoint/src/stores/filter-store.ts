'use client';

import { create } from 'zustand';
import type { SurfaceType, HomeAway } from '@/types';

export interface SearchFilters {
  jahrgang: string | null;
  liga: string | null;
  bundesland: string | null;
  radius_km: number | null;
  date_from: string | null;
  date_to: string | null;
  home_away: HomeAway | null;
  surface: SurfaceType | null;
}

interface FilterState extends SearchFilters {
  set: <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => void;
  reset: () => void;
  activeCount: () => number;
}

const initial: SearchFilters = {
  jahrgang: null,
  liga: null,
  bundesland: null,
  radius_km: null,
  date_from: null,
  date_to: null,
  home_away: null,
  surface: null,
};

export const useFilterStore = create<FilterState>((set, get) => ({
  ...initial,
  set: (key, value) => set({ [key]: value } as Partial<FilterState>),
  reset: () => set({ ...initial }),
  activeCount: () => {
    const s = get();
    return (Object.keys(initial) as (keyof SearchFilters)[]).filter(
      (k) => s[k] !== null && s[k] !== '',
    ).length;
  },
}));
