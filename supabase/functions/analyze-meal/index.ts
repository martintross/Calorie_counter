// Supabase Edge Function: analyze-meal
//
// Takes a meal photo or a description ("two eggs and a slice of toast") and asks Claude to list each
// food with an estimated portion and its nutrition. Only signed-in Morsel users can call it, and the
// Anthropic API key stays here on the server (set it as the ANTHROPIC_API_KEY secret in Supabase).
//
// Deploy: Supabase dashboard → Edge Functions → Deploy a new function → Via editor → name it
// "analyze-meal" → paste this file → Deploy.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';

const MODEL = 'claude-opus-5-5';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // base64 text; the app sends ~1024 px JPEGs well under this
const MAX_TEXT = 1000;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Nutrition for the estimated portion of each food (not per 100 g). Units are in the property names.
const NUTRIENTS = [
  'calories', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'sugar_g', 'saturated_fat_g', 'sodium_mg', 'cholesterol_mg',
  'vitamin_a_mcg', 'vitamin_c_mg', 'vitamin_d_mcg', 'vitamin_b12_mcg', 'calcium_mg', 'iron_mg', 'potassium_mg',
] as const;

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          portion: { type: 'string' },
          grams: { type: 'number' },
          ...Object.fromEntries(NUTRIENTS.map((n) => [n, { type: 'number' }])),
        },
        required: ['name', 'portion', 'grams', ...NUTRIENTS],
        additionalProperties: false,
      },
    },
    note: { type: 'string' },
  },
  required: ['items', 'note'],
  additionalProperties: false,
};

const SYSTEM = `You estimate nutrition for a calorie-tracking app. The user sends either a photo of food or drink, or a description of what they ate.

List each distinct food or drink as its own item, the way a person would log it: "Fried egg", "Sweet potato, roasted", "Black coffee". Combine things only when they're one dish (a sandwich, a bowl of soup).

For each item:
- name: short and plain, with the preparation when it matters for calories (fried, grilled, with dressing).
- portion: a household measure for the amount you estimate, e.g. "1 large egg", "1 cup", "2 slices".
- grams: your estimate of the portion's weight (for drinks, about 1 g per mL).
- Every nutrient value is for that whole portion, not per 100 g, using typical USDA values. Use 0 when a nutrient is absent or negligible.

From a photo, judge portion sizes from the plate, utensils and hands in the frame. Count only what is visible. Include drinks and sauces you can see.
From a description, use the amounts the person gives; when they give none, assume one typical serving.

Estimate rather than refuse when something is ambiguous, and mention the main assumption in "note" in one short sentence (for example the cooking oil you assumed). If the photo or text contains no food or drink, return no items and say so in "note".`;

type Item = { name: string; portion: string; grams: number } & Record<(typeof NUTRIENTS)[number], number>;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  // Only signed-in users: check their session with Supabase Auth before spending anything.
  const auth = req.headers.get('Authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? '';
  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  if (!auth.startsWith('Bearer ') || !user.ok) return json({ error: 'Sign in to use AI logging.' }, 401);

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json({ error: 'AI logging isn’t set up yet: the ANTHROPIC_API_KEY secret is missing in Supabase.' }, 503);

  let body: { image?: string; mediaType?: string; text?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Send JSON with "image" (base64) or "text".' }, 400);
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT) : '';
  const image = typeof body.image === 'string' ? body.image : '';
  const mediaType = IMAGE_TYPES.find((t) => t === body.mediaType) ?? 'image/jpeg';
  if (!image && !text) return json({ error: 'Send a photo or a description.' }, 400);
  if (image.length > MAX_IMAGE_BYTES) return json({ error: 'That photo is too large. Try again with a smaller one.' }, 413);

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: mediaType, data: image } });
  content.push({ type: 'text', text: image ? (text ? `Photo of my meal. Extra detail: ${text}` : 'Photo of my meal.') : `What I ate: ${text}` });

  const client = new Anthropic({ apiKey: key });
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      messages: [{ role: 'user', content }],
      // Low effort keeps the wait short; this is estimation, not deep reasoning.
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      // If a safety classifier declines, retry on Anthropic's recommended fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    if (response.stop_reason === 'refusal') return json({ error: 'The AI couldn’t analyze that. Try a different photo or description.' }, 422);
    if (response.stop_reason === 'max_tokens') return json({ error: 'That meal was too long to analyze in one go. Try fewer items.' }, 422);
    const textBlock = response.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') return json({ error: 'The AI returned no result. Try again.' }, 502);
    const parsed = JSON.parse(textBlock.text) as { items: Item[]; note: string };
    return json({ items: parsed.items, note: parsed.note, model: response.model });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'The AI is busy. Wait a moment and try again.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'The Anthropic API key in Supabase isn’t valid. Check the ANTHROPIC_API_KEY secret.' }, 503);
    if (e instanceof Anthropic.BadRequestError) return json({ error: `The AI request was rejected: ${e.message}` }, 400);
    if (e instanceof Anthropic.APIError) return json({ error: `The AI service had a problem (${e.status}). Try again.` }, 502);
    console.error(e);
    return json({ error: 'Something went wrong analyzing that. Try again.' }, 500);
  }
});
