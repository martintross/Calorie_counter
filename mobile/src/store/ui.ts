// Screen state that isn't saved: the day being viewed, the meal being built, and short confirmations.
import { create } from 'zustand';

import { today0 } from '@/lib/dates';
import type { MealItem } from '@/lib/types';

export type MealDraft = { id?: string; name: string; servings: number; items: MealItem[] };

type UI = {
  /** Day shown on Today and Nutrition (shared, so switching tabs keeps your place) */
  date: Date;
  setDate: (d: Date) => void;
  draft: MealDraft;
  setDraft: (d: MealDraft) => void;
  addToDraft: (items: { fid: string; qty: number }[]) => void;
  toast: { text: string; n: number } | null;
  showToast: (text: string) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useUI = create<UI>()((set) => ({
  date: today0(),
  setDate: (date) => set({ date }),
  draft: { name: '', servings: 1, items: [] },
  setDraft: (draft) => set({ draft }),
  // Adding a food that's already in the meal adds to its amount instead of listing it twice.
  addToDraft: (add) =>
    set((s) => {
      const items = s.draft.items.map((x) => ({ ...x }));
      for (const it of add) {
        const ex = items.find((x) => x.fid === it.fid);
        if (ex) ex.qty += it.qty;
        else items.push({ fid: it.fid, qty: it.qty });
      }
      return { draft: { ...s.draft, items } };
    }),
  toast: null,
  showToast: (text) => {
    clearTimeout(toastTimer);
    set((s) => ({ toast: { text, n: (s.toast?.n ?? 0) + 1 } }));
    toastTimer = setTimeout(() => set({ toast: null }), 2200);
  },
}));
