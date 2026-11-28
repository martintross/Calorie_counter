// Sample data so the app opens in a realistic state. "Reset sample data" in Me restores it.
import { addDays, dkey, today0 } from '@/lib/dates';
import { buildCatalog, EXERCISE, KEEP_DAYS, makeEntry, MEALS, r1 } from '@/lib/nutrition';
import type { AppData, Day, MealSlot, SavedMeal } from '@/lib/types';

export const SAMPLE_MEAL = (): SavedMeal => ({
  id: 'm_pbj', name: 'PB&J sandwich', servings: 1,
  items: [{ fid: 'multigrain', qty: 2 }, { fid: 'pbcrunchy', qty: 2 }, { fid: 'strawjam', qty: 1.5 }],
});
export const SAMPLE_RECIPE = (): SavedMeal => ({
  id: 'm_bowl', name: 'Chicken quinoa bowls (meal prep)', servings: 4,
  items: [{ fid: 'chicken', qty: 4 }, { fid: 'quinoa', qty: 3 }, { fid: 'broccoli', qty: 4 }, { fid: 'oil', qty: 2 }],
});

function mulberry(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let n = 0;
export const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function seed(): AppData {
  const T = today0();
  const rnd = mulberry(11);
  const pick = <X,>(a: X[]) => a[Math.floor(rnd() * a.length)];
  const meals = [SAMPLE_MEAL(), SAMPLE_RECIPE()];
  const { byId } = buildCatalog([], meals);
  const e = (id: string, q: number, m: MealSlot) => makeEntry(byId[id], q, m, uid(), byId);
  const tpl: Record<MealSlot, [string, number][][]> = {
    breakfast: [[['oatmeal', 1], ['blueberries', 0.5]], [['egg', 2], ['toast', 1]], [['yogurt', 1], ['blueberries', 1]], [['banana', 1], ['pb', 1]]],
    drinks: [[['coffee', 2]], [['latte', 1]], [['coffee', 1], ['cola', 1]], [['milk', 1]], [['coffee', 1], ['shake', 1]]],
    lunch: [[['caesar', 1]], [['turkeysand', 1], ['apple', 1]], [['quinoa', 1], ['chicken', 1], ['broccoli', 1]], [['burrito', 1]]],
    dinner: [[['salmon', 1], ['rice', 1], ['broccoli', 1]], [['pasta', 1.5], ['caesar', 0.5]], [['tacos', 2], ['beans', 1]], [['stirfry', 1], ['rice', 0.75]], [['pizza', 2]]],
    snacks: [[['almonds', 1]], [['apple', 1], ['pb', 2]], [['hummus', 1], ['carrots', 1]], [['chocolate', 1]], [['granola', 1]], [['cookie', 2]]],
  };
  const days: Record<string, Day> = {};
  for (let i = KEEP_DAYS - 1; i >= 1; i--) {
    const d: Day = { entries: [], ex: [] };
    for (const [m] of MEALS) {
      if ((m === 'snacks' || m === 'drinks') && rnd() < 0.3) continue;
      for (const [id, q] of pick(tpl[m])) d.entries.push(e(id, q, m));
    }
    if (rnd() < 0.45) {
      const x = pick(EXERCISE);
      d.ex.push({ id: uid(), name: x[0], cal: x[1] });
    }
    d.water = 4 + Math.floor(rnd() * 6);
    days[dkey(addDays(T, -i))] = d;
  }
  const today: Day = { entries: [], ex: [{ id: uid(), name: 'Walking, 30 min', cal: 120 }], water: 3 };
  ([['coffee', 1, 'drinks'], ['egg', 2, 'breakfast'], ['banana', 1, 'breakfast'], ['toast', 1, 'breakfast'], ['caesar', 1, 'lunch'], ['almonds', 1, 'snacks']] as [string, number, MealSlot][])
    .forEach(([id, q, m]) => today.entries.push(e(id, q, m)));
  days[dkey(T)] = today;
  const weights = [];
  for (let i = KEEP_DAYS; i >= 0; i -= i > 14 ? 3 : 2) {
    const w = 195 - (KEEP_DAYS - i) * 0.1 + (rnd() - 0.5) * 1.2;
    weights.push({ date: dkey(addDays(T, -i)), lb: r1(i === KEEP_DAYS ? 195 : w) });
  }
  return {
    version: 1,
    profile: {
      name: 'Sam', sex: 'female', age: 34, heightIn: 66, goal: 175, start: 195,
      startDate: dkey(addDays(T, -KEEP_DAYS)), activity: 1.375, rate: 1, macro: { mode: 'balanced' }, water: 8,
    },
    days, weights,
    recents: ['coffee', 'egg', 'banana', 'caesar', 'almonds', 'oatmeal', 'salmon', 'apple'],
    favorites: ['coffee', 'oatmeal', 'yogurt'],
    customFoods: [], meals,
  };
}
