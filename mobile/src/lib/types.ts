// Core data model. Everything the app stores is plain JSON so the same shapes can later be
// written to Supabase tables without changes.

/** Every nutrient tracked per serving. sod, chol, vc, ca, fe, pot are mg; va, vd, b12 are mcg; the rest grams (cal = kcal). */
export type Nutrients = {
  cal: number; p: number; c: number; f: number; fib: number;
  sug: number; sat: number; sod: number; chol: number;
  va: number; vc: number; vd: number; b12: number; ca: number; fe: number; pot: number;
};
export type NutrientKey = keyof Nutrients;

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'drinks';

export type Food = Nutrients & {
  id: string;
  name: string;
  /** Human serving label, e.g. "1 cup" */
  serving: string;
  /** Grams in one serving; enables logging by grams/ounces */
  g?: number;
  /** Search keywords (lowercase) */
  k: string[];
  barcode?: string;
  /** Packaged product (shown as scan samples) */
  pkg?: boolean;
  /** Set on foods the user created or looked up */
  user?: boolean;
  /** Saved meal / recipe */
  isMeal?: boolean;
  items?: MealItem[];
  /** How many servings a recipe makes (nutrients above are per serving) */
  servings?: number;
};

export type MealItem = { fid: string; qty: number; name?: string; serving?: string };

/** A custom food the user typed in from a label, or a product found by barcode. */
export type CustomFood = Omit<Food, 'k' | 'user' | 'isMeal' | 'items' | 'servings'>;

/** A saved meal or recipe: a named list of ingredients. Nutrition is derived, never stored. */
export type SavedMeal = { id: string; name: string; servings: number; items: MealItem[] };

export type Unit = 'serv' | 'g' | 'oz';

/** One logged item. Nutrients are a per-serving snapshot so later edits to a food don't rewrite history. */
export type Entry = Nutrients & {
  id: string;
  fid: string;
  name: string;
  serving: string;
  qty: number;
  meal: MealSlot;
  g?: number;
  unit?: { u: 'g' | 'oz'; amt: number };
  isMeal?: boolean;
  recipeServings?: number;
  items?: MealItem[];
};

export type Exercise = { id: string; name: string; cal: number };

export type Day = { entries: Entry[]; ex: Exercise[]; water?: number };

export type MacroMode =
  | { mode: 'balanced' | 'highprotein' | 'lowcarb' }
  | { mode: 'pct'; pp: number; cc: number; ff: number; fib: number }
  | { mode: 'custom'; p: number; c: number; f: number; fib: number };

export type Profile = {
  name: string;
  sex: 'female' | 'male';
  age: number;
  heightIn: number;
  start: number;
  goal: number;
  startDate: string;
  activity: number;
  /** Target loss in lb per week (0 = maintain) */
  rate: number;
  macro: MacroMode;
  /** Water goal in 8 fl oz cups */
  water: number;
  /** Agreed to send photos/descriptions to the AI (Claude) for recognition */
  aiConsent?: boolean;
};

export type WeighIn = { date: string; lb: number };

export type AppData = {
  version: number;
  profile: Profile;
  /** Keyed by YYYY-MM-DD local date */
  days: Record<string, Day>;
  weights: WeighIn[];
  recents: string[];
  favorites: string[];
  customFoods: CustomFood[];
  meals: SavedMeal[];
};
