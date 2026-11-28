// Turns "two eggs, a slice of toast and a coffee" into food matches.
// This is the offline stand-in; the cloud version will send the text to Claude.
import type { Food } from '@/lib/types';

const NUMW: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, couple: 2 };
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');

export type Parsed = { items: { fid: string; qty: number }[]; miss: string[] };

export function parseMeal(text: string, foods: Food[]): Parsed {
  const items: Parsed['items'] = [];
  const miss: string[] = [];
  const chunks = text
    .toLowerCase()
    .replace(/[.!?]/g, '')
    .split(/,|;|\band\b|\bwith\b|\bplus\b|\bthen\b|\balso\b/)
    .map((c) => c.replace(/^\s*(i\s+)?(had|ate|drank|have|some)\s+/, '').trim())
    .filter(Boolean);
  for (const ch of chunks) {
    let best: Food | null = null;
    let bl = 0;
    for (const f of foods)
      for (const k of f.k)
        if (k.length > bl && new RegExp(`(^|\\W)${escapeRe(k)}(\\W|$)`).test(ch)) {
          best = f;
          bl = k.length;
        }
    if (!best) {
      miss.push(ch);
      continue;
    }
    const m = ch.match(/(\d+(?:\.\d+)?|\b(?:a|an|one|two|three|four|five|six|half|couple)\b)/);
    let q = m ? (isNaN(Number(m[1])) ? NUMW[m[1]] : parseFloat(m[1])) : 1;
    if (/\bhalf\b/.test(ch) && q !== 0.5) q = q * 0.5 || 0.5;
    items.push({ fid: best.id, qty: q });
  }
  return { items, miss };
}
