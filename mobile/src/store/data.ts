// The app's data, saved on the device with AsyncStorage.
//
// Every screen reads and writes through this store's actions, never through AsyncStorage directly.
// That keeps the switch to Supabase contained: the actions stay the same and gain a sync step.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addDays, dkey, today0 } from '@/lib/dates';
import { buildCatalog, KEEP_DAYS, makeEntry, r1, zero } from '@/lib/nutrition';
import { seed, uid } from '@/lib/seed';
import type { AppData, CustomFood, Day, Entry, Food, MacroMode, MealItem, MealSlot, Profile, SavedMeal } from '@/lib/types';

type Actions = {
  logFood: (date: string, food: Food, qty: number, meal: MealSlot, unit?: Entry['unit']) => void;
  logMany: (date: string, items: { food: Food; qty: number }[], meal: MealSlot) => void;
  quickAdd: (date: string, cal: number, meal: MealSlot) => void;
  updateEntry: (date: string, id: string, patch: { qty: number; meal: MealSlot; unit?: Entry['unit'] }) => void;
  deleteEntry: (date: string, id: string) => void;
  copyEntries: (from: string, to: string, meal?: MealSlot) => number;
  addExercise: (date: string, name: string, cal: number) => void;
  removeExercise: (date: string, id: string) => void;
  changeWater: (date: string, delta: number) => void;
  recordWeight: (lb: number) => void;
  toggleFavorite: (fid: string) => void;
  addCustomFood: (f: Omit<CustomFood, 'id'> & { id?: string }) => string;
  saveMeal: (m: { id?: string; name: string; servings: number; items: MealItem[] }) => string;
  deleteMeal: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  setMacro: (m: MacroMode) => void;
  resetSample: () => void;
  /** Keep goals and settings, remove every log, food and meal. */
  clearLogs: () => void;
};

type Store = AppData & Actions & { hydrated: boolean };

const getDay = (days: Record<string, Day>, k: string): Day => days[k] ?? { entries: [], ex: [] };

/** Drop food/exercise days older than the retention window. */
function prune(days: Record<string, Day>) {
  const cut = dkey(addDays(today0(), -(KEEP_DAYS - 1)));
  const out: Record<string, Day> = {};
  for (const k in days) if (k >= cut) out[k] = days[k];
  return out;
}

export const useData = create<Store>()(
  persist(
    (set, get) => {
      const catalog = () => buildCatalog(get().customFoods, get().meals).byId;
      const editDay = (k: string, fn: (d: Day) => Day) => set((s) => ({ days: prune({ ...s.days, [k]: fn(getDay(s.days, k)) }) }));
      // One-off AI estimates (ids starting with ai_) aren't in the food list, so they don't go into Recent.
      const remember = (fid: string) => { if (!fid.startsWith('ai_')) set((s) => ({ recents: [fid, ...s.recents.filter((x) => x !== fid)].slice(0, 12) })); };
      return {
        ...seed(),
        hydrated: false,

        logFood: (date, food, qty, meal, unit) => {
          const e = makeEntry(food, qty, meal, uid(), catalog());
          if (unit) e.unit = unit;
          editDay(date, (d) => ({ ...d, entries: [...d.entries, e] }));
          remember(food.id);
        },
        logMany: (date, items, meal) => {
          const byId = catalog();
          const es = items.map(({ food, qty }) => makeEntry(food, qty, meal, uid(), byId));
          editDay(date, (d) => ({ ...d, entries: [...d.entries, ...es] }));
          items.forEach(({ food }) => remember(food.id));
        },
        quickAdd: (date, cal, meal) => {
          const e: Entry = { ...zero(), id: uid(), fid: 'quick', name: 'Quick add', serving: `${cal} cal`, cal, qty: 1, meal };
          editDay(date, (d) => ({ ...d, entries: [...d.entries, e] }));
        },
        updateEntry: (date, id, patch) =>
          editDay(date, (d) => ({
            ...d,
            entries: d.entries.map((e) => {
              if (e.id !== id) return e;
              const next = { ...e, qty: patch.qty, meal: patch.meal };
              if (patch.unit) next.unit = patch.unit;
              else delete next.unit;
              return next;
            }),
          })),
        deleteEntry: (date, id) => editDay(date, (d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) })),
        copyEntries: (from, to, meal) => {
          const src = get().days[from];
          if (!src) return 0;
          const es = src.entries.filter((e) => !meal || e.meal === meal).map((e) => ({ ...JSON.parse(JSON.stringify(e)), id: uid() }) as Entry);
          editDay(to, (d) => ({ ...d, entries: [...d.entries, ...es] }));
          return es.length;
        },
        addExercise: (date, name, cal) => editDay(date, (d) => ({ ...d, ex: [...d.ex, { id: uid(), name, cal }] })),
        removeExercise: (date, id) => editDay(date, (d) => ({ ...d, ex: d.ex.filter((x) => x.id !== id) })),
        changeWater: (date, delta) => editDay(date, (d) => ({ ...d, water: Math.max(0, (d.water || 0) + delta) })),
        recordWeight: (lb) => {
          const k = dkey(today0());
          set((s) => ({ weights: [...s.weights.filter((w) => w.date !== k), { date: k, lb: r1(lb) }].sort((a, b) => (a.date < b.date ? -1 : 1)) }));
        },
        toggleFavorite: (fid) =>
          set((s) => ({ favorites: s.favorites.includes(fid) ? s.favorites.filter((x) => x !== fid) : [fid, ...s.favorites] })),
        addCustomFood: (f) => {
          const id = f.id ?? `c_${uid()}`;
          set((s) => ({ customFoods: [...s.customFoods.filter((x) => x.id !== id), { ...f, id } as CustomFood] }));
          return id;
        },
        saveMeal: ({ id, name, servings, items }) => {
          const mid = id ?? `m_${uid()}`;
          const meal: SavedMeal = { id: mid, name, servings: Math.max(1, Math.round(servings || 1)), items };
          set((s) => ({ meals: s.meals.some((m) => m.id === mid) ? s.meals.map((m) => (m.id === mid ? meal : m)) : [...s.meals, meal] }));
          return mid;
        },
        deleteMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id), recents: s.recents.filter((x) => x !== id) })),
        updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
        setMacro: (m) => set((s) => ({ profile: { ...s.profile, macro: m } })),
        resetSample: () => set({ ...seed() }),
        clearLogs: () => set({ days: {}, weights: [], recents: [], favorites: [], customFoods: [], meals: [] }),
      };
    },
    {
      name: 'morsel-data',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Only the data is saved, not the action functions or the hydration flag.
      partialize: ({ version, profile, days, weights, recents, favorites, customFoods, meals }): AppData =>
        ({ version, profile, days, weights, recents, favorites, customFoods, meals }),
      onRehydrateStorage: () => (state) => {
        if (state) state.days = prune(state.days);
        useData.setState({ hydrated: true });
      },
    },
  ),
);

/** The searchable food list (built-in + custom foods + saved meals), recomputed only when those change. */
export function useCatalog() {
  const customFoods = useData((s) => s.customFoods);
  const meals = useData((s) => s.meals);
  return useMemo(() => buildCatalog(customFoods, meals), [customFoods, meals]);
}
