# Morsel (iOS app)

A calorie and nutrition tracker built with Expo (SDK 58) and React Native. It runs in the free **Expo Go** app on iPhone.

This first version stores everything **on the phone** (AsyncStorage). Sign-in, cloud sync and AI photo/voice logging come next, with Supabase.

## Run it on your iPhone

You need a computer (Windows, Mac or Linux) on the same Wi-Fi as your phone.

1. Install [Node.js](https://nodejs.org) LTS on the computer, and **Expo Go** from the App Store on the iPhone.
2. In a terminal:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
3. Scan the QR code with the iPhone Camera app. Morsel opens in Expo Go and reloads whenever the code changes.

If your phone and computer are on different networks, use `npx expo start --tunnel`.

To try it in a browser instead: `npx expo start --web` (the camera scanner is replaced by typed barcodes there).

## What's in it

| Screen | What it does |
|---|---|
| **Today** | Calorie ring (budget, food, exercise), protein and fiber rings, carbs and fat bars. Meals: Breakfast, Lunch, Dinner, Snacks, Drinks. Copy a meal from yesterday, quick water counter, exercise, saved meals, copy a past day to today. |
| **+ (Add food)** | Search (favorites, saved meals, recents, quick-add calories), **Scan** a barcode with the camera (looks up Open Food Facts), **Photo** (AI results simulated for now), **Describe** (type or dictate “two eggs and a coffee”). |
| **Food detail** | Servings, grams or ounces; nutrients update as you type; favorite star; edit or delete a logged item. |
| **Meal builder** | Saved meals and multi-serving recipes, with ingredients from search, scan, photo or a custom food. A logged meal is one entry with a snapshot of its ingredients. |
| **Custom food** | Label numbers including sugars, saturated fat, sodium, cholesterol, serving weight and optional vitamins and minerals. |
| **Progress** | This week's calories split by protein, carbs, fiber and fat; 4-week daily averages (chart and table); streak; weight trend and goal date. |
| **History** | Last 3 months of logged days, with copy-to-today. |
| **Nutrition** | Water tracker, a Nutrition Facts label for the day, vitamins and minerals (% Daily Value), and a 7-day totals table. |
| **Me** (round initial, top right) | Daily budget (Mifflin-St Jeor), macro targets (presets, custom % of calories or custom grams), water goal, your plan, reset sample data. |

Food and exercise logs are kept for 3 months (`KEEP_DAYS` in `src/lib/nutrition.ts`); weigh-ins are kept for good.

## Code map

```
src/
  app/                 Screens (Expo Router: each file is a route)
    (tabs)/            Today, Progress, History, Nutrition, and the + button
    log.tsx            Add food
    food/[id].tsx      Food detail / edit a logged item
    meal-builder/      Create or edit a meal, add ingredients
    custom-food.tsx, exercise.tsx, weight.tsx, me.tsx
  components/          UI building blocks, charts, the food picker
  data/foods.ts        Built-in sample food database (~45 foods)
  lib/                 Pure logic: types, nutrition math, dates, text parser, sample data
  services/            Barcode lookup (Open Food Facts) and AI (simulated)
  store/data.ts        All saved data and every action that changes it
  store/ui.ts          Screen state that isn't saved
  theme.ts             Colors (light and dark) and fonts
```

## Checks

```bash
npx tsc --noEmit   # typecheck
npx eslint src     # lint
```

## Next: Supabase

Screens never touch storage directly; they call actions in `src/store/data.ts`. The switch keeps those actions and adds sync behind them:

1. **Auth**: email or Sign in with Apple; account deletion inside the app (App Store requirement).
2. **Tables** mirroring `src/lib/types.ts`: `profiles`, `entries`, `exercises`, `water`, `weigh_ins`, `custom_foods`, `meals`, `favorites`, each with a `user_id` and row-level security so people only see their own rows.
3. **Sync**: keep the on-device store as a cache so logging works offline, and push changes when online. Existing local data uploads on first sign-in.
4. **Edge Function for AI**: `services/ai.ts` calls a Supabase function that sends the photo or text to Claude. The Anthropic API key lives only on the server.
5. **Consent screen** before any photo or text is sent to the AI.

You'll need: a free Supabase project (its URL and public anon key go in the app), and an Anthropic API key (stored as a Supabase secret, never in the app).
