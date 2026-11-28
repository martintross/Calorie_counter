import { BUILTIN_FOODS } from '@/data/foods';
import { addDays, dkey } from '@/lib/dates';
import type {
  AppData, CustomFood, Day, Entry, Food, MealItem, MealSlot, Nutrients, NutrientKey, Profile, SavedMeal, Unit,
} from '@/lib/types';

export const VK = ['va', 'vc', 'vd', 'b12', 'ca', 'fe', 'pot'] as const;
export const NK: NutrientKey[] = ['cal', 'p', 'c', 'f', 'fib', 'sug', 'sat', 'sod', 'chol', ...VK];

export const MEALS: [MealSlot, string][] = [
  ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snacks', 'Snacks'], ['drinks', 'Drinks'],
];
export const mealLabel = (m: MealSlot) => MEALS.find(([k]) => k === m)?.[1] ?? m;

export const EXERCISE: [string, number][] = [
  ['Walking, 30 min', 120], ['Running, 30 min', 300], ['Cycling, 30 min', 240],
  ['Strength training, 30 min', 150], ['Yoga, 45 min', 140], ['Swimming, 30 min', 250],
];

/** Food and exercise logs are kept for 3 months; weigh-ins are kept for good. */
export const KEEP_DAYS = 91;

export const r1 = (n: number) => Math.round(n * 10) / 10;
export const fmt = (n: number) => Math.round(n).toLocaleString();
export const vamt = (v: number) => (v >= 100 ? fmt(v) : String(r1(v)));
export const qtyLabel = (q: number) =>
  ({ 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½' } as Record<number, string>)[q] ?? String(r1(q));

export const zero = (): Nutrients => Object.fromEntries(NK.map((n) => [n, 0])) as Nutrients;

export function defaultMeal(now = new Date()): MealSlot {
  const h = now.getHours() + now.getMinutes() / 60;
  if (h < 10.5) return 'breakfast';
  if (h < 14.5) return 'lunch';
  if (h < 17) return 'snacks';
  if (h < 21) return 'dinner';
  return 'snacks';
}

/** Sum of ingredients (whole recipe). */
export function mealTotals(items: MealItem[], byId: Record<string, Food>): Nutrients {
  const t = zero();
  for (const it of items) {
    const f = byId[it.fid];
    if (!f) continue;
    for (const n of NK) t[n] += (f[n] || 0) * it.qty;
  }
  return t;
}

/**
 * The searchable food list: built-in foods, the user's custom foods, then saved meals/recipes
 * (whose nutrition is derived per serving from their ingredients).
 */
export function buildCatalog(customFoods: CustomFood[], meals: SavedMeal[]) {
  const list: Food[] = [...BUILTIN_FOODS];
  const byId: Record<string, Food> = Object.fromEntries(list.map((f) => [f.id, f]));
  for (const cf of customFoods) {
    const f: Food = { ...zero(), ...cf, k: [cf.name.toLowerCase()], user: true };
    list.push(f);
    byId[f.id] = f;
  }
  for (const m of meals) {
    const items = m.items.filter((it) => byId[it.fid]);
    const n = Math.max(1, m.servings || 1);
    const t = mealTotals(items, byId);
    for (const k of NK) t[k] /= n;
    const f: Food = {
      ...t, id: m.id, name: m.name, serving: n > 1 ? `1 serving (recipe makes ${n})` : '1 meal',
      items, servings: n, user: true, isMeal: true, k: [m.name.toLowerCase()],
    };
    list.push(f);
    byId[f.id] = f;
  }
  return { list, byId };
}

/** A logged item keeps a snapshot of the food, so editing a meal later doesn't rewrite past days. */
export function makeEntry(food: Food, qty: number, meal: MealSlot, id: string, byId: Record<string, Food>): Entry {
  const e: Entry = { ...zero(), id, fid: food.id, name: food.name, serving: food.serving, qty, meal };
  for (const n of NK) e[n] = food[n] || 0;
  if (food.g) e.g = food.g;
  if (food.isMeal && food.items) {
    e.isMeal = true;
    e.recipeServings = food.servings || 1;
    e.items = food.items.map((it) => ({
      fid: it.fid, qty: it.qty,
      name: byId[it.fid]?.name ?? it.name, serving: byId[it.fid]?.serving ?? it.serving,
    }));
  }
  return e;
}

export function entryDesc(e: Entry) {
  if (e.isMeal) {
    const n = e.recipeServings || 1;
    const count = e.items?.length ?? 0;
    if (n > 1) return `Recipe · ${qtyLabel(e.qty)} of ${n} servings`;
    return `My meal · ${count} ingredient${count === 1 ? '' : 's'}${e.qty !== 1 ? ` · ${qtyLabel(e.qty)} servings` : ''}`;
  }
  if (e.unit) return `${r1(e.unit.amt)} ${e.unit.u}`;
  return `${qtyLabel(r1(e.qty))} × ${e.serving}`;
}

/** Converts an amount in grams/ounces into servings of a food. */
export const toQty = (f: { g?: number }, u: Unit, amt: number) =>
  u === 'g' && f.g ? amt / f.g : u === 'oz' && f.g ? (amt * 28.35) / f.g : amt;

export type DayTotals = Nutrients & { ex: number; water: number };
export function totals(d?: Day): DayTotals {
  const t = { ...zero(), ex: 0, water: 0 };
  if (!d) return t;
  for (const e of d.entries) for (const n of NK) t[n] += (e[n] || 0) * e.qty;
  t.ex = d.ex.reduce((a, x) => a + x.cal, 0);
  t.water = d.water || 0;
  return t;
}

export const latestWeight = (data: AppData) =>
  data.weights.length ? data.weights[data.weights.length - 1].lb : data.profile.start;

/** Mifflin-St Jeor resting rate × activity, minus 500 cal/day per lb/week of planned loss, with safe floors. */
export function budget(p: Profile, weightLb: number) {
  const kg = weightLb * 0.4536;
  const cm = p.heightIn * 2.54;
  const bmr = 10 * kg + 6.25 * cm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  return Math.max(p.sex === 'male' ? 1500 : 1200, Math.round((bmr * p.activity - p.rate * 500) / 10) * 10);
}

export const SPLITS: Record<'balanced' | 'highprotein' | 'lowcarb', [string, number, number, number]> = {
  balanced: ['Balanced (30% protein, 40% carbs, 30% fat)', 0.3, 0.4, 0.3],
  highprotein: ['High protein (40 / 30 / 30)', 0.4, 0.3, 0.3],
  lowcarb: ['Lower carb (30 / 20 / 50)', 0.3, 0.2, 0.5],
};

export type Targets = Nutrients & { water: number };
export function targets(p: Profile, b: number): Targets {
  const m = p.macro;
  let mac: { p: number; c: number; f: number; fib: number };
  if (m.mode === 'custom') mac = { p: m.p, c: m.c, f: m.f, fib: m.fib };
  else if (m.mode === 'pct')
    mac = { p: Math.round((b * m.pp) / 100 / 4), c: Math.round((b * m.cc) / 100 / 4), f: Math.round((b * m.ff) / 100 / 9), fib: m.fib };
  else {
    const [, pp, cc, ff] = SPLITS[m.mode] ?? SPLITS.balanced;
    mac = { p: Math.round((b * pp) / 4), c: Math.round((b * cc) / 4), f: Math.round((b * ff) / 9), fib: Math.round((b / 1000) * 14) };
  }
  return {
    ...mac, cal: b,
    // Limits follow the US Daily Values: sat fat under 10% of calories, sodium 2,300 mg, cholesterol 300 mg, sugars 50 g.
    sat: Math.round((b * 0.1) / 9), sod: 2300, chol: 300, sug: 50,
    // Vitamins and minerals: FDA Daily Values for adults.
    va: 900, vc: 90, vd: 20, b12: 2.4, ca: 1300, fe: 18, pot: 4700,
    water: p.water || 8,
  };
}

/** Label rows: [name, key, unit, kind, indented]. "goal" = aim to reach; "limit" = stay under. */
export const LABEL_ROWS: [string, NutrientKey, string, 'goal' | 'limit', boolean?][] = [
  ['Calories', 'cal', '', 'goal'], ['Total fat', 'f', 'g', 'goal'], ['Saturated fat', 'sat', 'g', 'limit', true],
  ['Cholesterol', 'chol', 'mg', 'limit'], ['Sodium', 'sod', 'mg', 'limit'], ['Total carbohydrate', 'c', 'g', 'goal'],
  ['Dietary fiber', 'fib', 'g', 'goal', true], ['Total sugars', 'sug', 'g', 'limit', true], ['Protein', 'p', 'g', 'goal'],
];
export const VIT_ROWS: [string, NutrientKey, string][] = [
  ['Vitamin A', 'va', 'mcg'], ['Vitamin C', 'vc', 'mg'], ['Vitamin D', 'vd', 'mcg'], ['Vitamin B12', 'b12', 'mcg'],
  ['Calcium', 'ca', 'mg'], ['Iron', 'fe', 'mg'], ['Potassium', 'pot', 'mg'],
];
export const labelAmt = (v: number, u: string) => (u === 'mg' || u === '' ? fmt(v) : String(r1(v)));

/** Splits calories by source (protein 4, net carbs 4, fiber 2, fat 9 cal/g), scaled to add up to the logged total. */
export function splitCal(t: Nutrients): { key: 'p' | 'c' | 'fib' | 'f'; cal: number }[] {
  const parts = [
    { key: 'p' as const, v: t.p * 4 }, { key: 'c' as const, v: Math.max(0, t.c - t.fib) * 4 },
    { key: 'fib' as const, v: t.fib * 2 }, { key: 'f' as const, v: t.f * 9 },
  ];
  const sum = parts.reduce((a, x) => a + x.v, 0) || 1;
  return parts.map((x) => ({ key: x.key, cal: (x.v / sum) * t.cal }));
}

/** Four rolling 7-day weeks ending today, oldest first. Averages use only days with food logged. */
export function weeks(days: Record<string, Day>, today: Date) {
  return [3, 2, 1, 0].map((n) => {
    const end = addDays(today, -7 * n);
    const start = addDays(end, -6);
    const sum = { ...zero(), ex: 0 };
    let logged = 0;
    for (let i = 0; i < 7; i++) {
      const dd = days[dkey(addDays(start, i))];
      if (!dd?.entries.length) continue;
      logged++;
      const t = totals(dd);
      for (const k of [...NK, 'ex'] as const) sum[k] += t[k];
    }
    const avg = { ...sum };
    for (const k of [...NK, 'ex'] as const) avg[k] = logged ? sum[k] / logged : 0;
    return { start, end, logged, avg, current: n === 0 };
  });
}

/** Consecutive days with food logged, ending today (or yesterday if today is still empty). */
export function streak(days: Record<string, Day>, today: Date) {
  let s = 0;
  for (let i = days[dkey(today)]?.entries.length ? 0 : 1; ; i++) {
    if (days[dkey(addDays(today, -i))]?.entries.length) s++;
    else break;
  }
  return s;
}
