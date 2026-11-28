// Barcode lookup against Open Food Facts (free, no key). Runs on the phone, so it works in Expo Go.
// Nutrition is converted to one serving when the product lists a serving size, otherwise to 100 g.
import type { CustomFood } from '@/lib/types';

type OFFNutriments = Record<string, number | string | undefined>;

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) || 0 : 0);

export async function lookupBarcode(code: string): Promise<Omit<CustomFood, 'id'> | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Morsel/1.0 (personal calorie tracker)' } });
  if (!res.ok) return null;
  const json = await res.json();
  const p = json?.product;
  if (json?.status !== 1 || !p) return null;
  const n: OFFNutriments = p.nutriments ?? {};
  const sq = num(p.serving_quantity);
  const per = sq > 0 ? 'serving' : '100g';
  const scale = (key: string) => num(n[`${key}_${per}`] ?? (per === 'serving' && sq ? num(n[`${key}_100g`]) * (sq / 100) : 0));
  const name = [p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' · ') || `Product ${code}`;
  return {
    name,
    serving: per === 'serving' ? p.serving_size || `${sq} g` : '100 g',
    g: per === 'serving' ? sq : 100,
    barcode: code,
    cal: scale('energy-kcal'), p: scale('proteins'), c: scale('carbohydrates'), f: scale('fat'), fib: scale('fiber'),
    sug: scale('sugars'), sat: scale('saturated-fat'),
    // Open Food Facts reports sodium, cholesterol and minerals in grams; vitamins A, D, B12 in grams too.
    sod: scale('sodium') * 1000, chol: scale('cholesterol') * 1000,
    va: scale('vitamin-a') * 1e6, vc: scale('vitamin-c') * 1000, vd: scale('vitamin-d') * 1e6, b12: scale('vitamin-b12') * 1e6,
    ca: scale('calcium') * 1000, fe: scale('iron') * 1000, pot: scale('potassium') * 1000,
  };
}
