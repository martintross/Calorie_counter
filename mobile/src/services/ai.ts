// AI meal recognition through the "analyze-meal" Supabase Edge Function, which calls Claude.
// The Anthropic API key lives only in Supabase; the app sends the signed-in user's session so the
// function can check who's asking. Nothing is stored: the photo or text is used once and discarded.
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { zero } from '@/lib/nutrition';
import { uid } from '@/lib/seed';
import { supabase } from '@/lib/supabase';
import type { Food, Nutrients } from '@/lib/types';

/** One food as Claude returns it: nutrition for the estimated portion. */
type AiItem = {
  name: string; portion: string; grams: number;
  calories: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; sugar_g: number;
  saturated_fat_g: number; sodium_mg: number; cholesterol_mg: number; vitamin_a_mcg: number; vitamin_c_mg: number;
  vitamin_d_mcg: number; vitamin_b12_mcg: number; calcium_mg: number; iron_mg: number; potassium_mg: number;
};

export type AiResult = { foods: Food[]; note: string };

const num = (v: unknown) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);

/** Turns an AI estimate into a food: one serving = the portion Claude estimated. */
function toFood(it: AiItem): Food {
  const n: Nutrients = {
    ...zero(),
    cal: num(it.calories), p: num(it.protein_g), c: num(it.carbs_g), f: num(it.fat_g), fib: num(it.fiber_g),
    sug: num(it.sugar_g), sat: num(it.saturated_fat_g), sod: num(it.sodium_mg), chol: num(it.cholesterol_mg),
    va: num(it.vitamin_a_mcg), vc: num(it.vitamin_c_mg), vd: num(it.vitamin_d_mcg), b12: num(it.vitamin_b12_mcg),
    ca: num(it.calcium_mg), fe: num(it.iron_mg), pot: num(it.potassium_mg),
  };
  const name = String(it.name || 'Food').slice(0, 80);
  return { ...n, id: `ai_${uid()}`, name, serving: String(it.portion || '1 serving').slice(0, 60), g: num(it.grams) || undefined, k: [name.toLowerCase()] };
}

/** True for foods that came from an AI estimate and aren't saved in the food list. */
export const isAiFood = (id: string) => id.startsWith('ai_');

// Name the function was deployed under in Supabase (the dashboard suggested "quick-worker").
// The code is supabase/functions/analyze-meal/index.ts.
const FUNCTION_NAME = process.env.EXPO_PUBLIC_AI_FUNCTION ?? 'quick-worker';

async function call(body: Record<string, string>): Promise<AiResult> {
  const { data, error } = await supabase.functions.invoke<{ items: AiItem[]; note: string; error?: string }>(FUNCTION_NAME, { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const res = error.context as Response;
      if (res.status === 404) throw new Error(`AI logging isn’t set up yet: no “${FUNCTION_NAME}” function is deployed in Supabase.`);
      let msg = '';
      try { msg = (await res.json())?.error ?? ''; } catch { /* not JSON */ }
      throw new Error(msg || `The AI service returned an error (${res.status}).`);
    }
    if (error instanceof FunctionsFetchError) throw new Error('Couldn’t reach the AI service. Check your connection and try again.');
    throw new Error(error.message);
  }
  return { foods: (data?.items ?? []).map(toFood), note: data?.note ?? '' };
}

/** Shrinks the photo (long side 1024 px, JPEG) so it uploads quickly, then asks Claude what's in it. */
export async function analyzeMealPhoto(uri: string, size?: { width: number; height: number }): Promise<AiResult> {
  const ctx = ImageManipulator.manipulate(uri);
  if (size && Math.max(size.width, size.height) > 1024)
    ctx.resize(size.width >= size.height ? { width: 1024 } : { height: 1024 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!out.base64) throw new Error('Couldn’t read that photo. Try another one.');
  return call({ image: out.base64, mediaType: 'image/jpeg' });
}

export function analyzeMealText(text: string): Promise<AiResult> {
  return call({ text });
}
