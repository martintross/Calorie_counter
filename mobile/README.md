# Morsel (iOS app)

A calorie and nutrition tracker built with Expo (SDK 58) and React Native. It runs in the free **Expo Go** app on iPhone.

Everything is saved **on the phone** first, so it works offline. Signing in (Me → tap your name) backs it up to Supabase and syncs between devices.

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

## Supabase (sign-in and sync)

Project: `https://crdryvnrtywpfqegovrj.supabase.co`. The app uses the **publishable** key, which is meant to ship in apps; row-level security in the database keeps each person's data private. Never put the secret key in the app.

**One-time setup in the Supabase dashboard:**

1. **SQL Editor → New query** → paste [`supabase/migrations/0001_morsel_schema.sql`](../supabase/migrations/0001_morsel_schema.sql) → **Run**. It creates the tables, privacy rules and the delete-account function. Running it again is safe.
2. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email" if you want new accounts to work immediately. (With it on, new users must click an emailed link before signing in, and Supabase's default link points to a web address that doesn't exist yet.)

**How sync works** (`src/store/sync.ts`):

- Changes are saved on the phone, tracked, and uploaded about 1.5 seconds later; the app downloads changes from other devices when it opens or comes back to the foreground.
- Records are a day (food, exercise, water), a weigh-in, a custom food, a saved meal, and the profile. If the same record changed on two devices, the one still waiting to upload wins.
- The first time a phone signs in, you choose: start fresh or upload this phone's data (new account), or use the account's data or merge this phone's in (existing account).
- The cloud keeps the same 3 months of food logs as the phone. Weigh-ins are kept for good.
- **Delete account** (Account screen) deletes the user and all their cloud data.

## AI photo and Describe logging

**Photo** and **Describe** send the photo or text to the `analyze-meal` Supabase Edge Function ([`supabase/functions/analyze-meal/index.ts`](../supabase/functions/analyze-meal/index.ts)), which asks Claude (`claude-opus-5-5`, low effort, structured JSON output) for each food, its estimated portion, and nutrition for that portion. The app:

- requires sign-in (the function checks the user's session, so nobody else can spend your API credit);
- asks for consent before the first photo or description is sent (Me → AI food recognition turns it off);
- shrinks photos to 1024 px JPEG before upload;
- shows an editable list (amounts, remove) before anything is logged. AI foods log as one-off entries; when added to a saved meal they're saved as custom foods.

Without sign-in or consent, Describe falls back to the offline matcher against the built-in food list.

**One-time setup in the Supabase dashboard:**

1. **Edge Functions → Secrets**: add `ANTHROPIC_API_KEY` with your key from console.anthropic.com. It lives only on the server.
2. **Edge Functions → Deploy a new function → Via editor**: replace the sample code with `supabase/functions/analyze-meal/index.ts` and **Deploy**. This project's function is named `quick-worker` (the name the dashboard suggested); the app calls that name (`FUNCTION_NAME` in `src/services/ai.ts`, or set `EXPO_PUBLIC_AI_FUNCTION`).
