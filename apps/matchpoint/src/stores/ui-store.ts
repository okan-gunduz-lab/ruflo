'use client';

import { create } from 'zustand';

export interface Toast {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface UIState {
  toasts: Toast[];
  addToast: (message: string, variant?: Toast['variant']) => void;
  removeToast: (id: string) => void;
  filterSheetOpen: boolean;
  setFilterSheetOpen: (open: boolean) => void;
}

let toastSeq = 0;

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  addToast: (message, variant = 'info') => {
    const id = `t${++toastSeq}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3500);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  filterSheetOpen: false,
  setFilterSheetOpen: (open) => set({ filterSheetOpen: open }),
}));

/** Convenience hook: `const toast = useToast(); toast.success('...')` */
export function useToast() {
  const add = useUIStore((s) => s.addToast);
  return {
    success: (m: string) => add(m, 'success'),
    error: (m: string) => add(m, 'error'),
    info: (m: string) => add(m, 'info'),
  };
}
