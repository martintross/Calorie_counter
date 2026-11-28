// "Add food": the + button. Pick a meal, then search, scan, snap or describe.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FoodPicker } from '@/components/FoodPicker';
import { Chips, Screen, T } from '@/components/ui';
import { dkey } from '@/lib/dates';
import { defaultMeal, MEALS } from '@/lib/nutrition';
import type { MealSlot } from '@/lib/types';
import { useCatalog, useData } from '@/store/data';
import { useUI } from '@/store/ui';

export default function LogFood() {
  const params = useLocalSearchParams<{ meal?: MealSlot }>();
  const [meal, setMeal] = useState<MealSlot>(params.meal ?? defaultMeal());
  const date = dkey(useUI((s) => s.date));
  const { byId } = useCatalog();
  const logMany = useData((s) => s.logMany);
  const quickAdd = useData((s) => s.quickAdd);
  const showToast = useUI((s) => s.showToast);

  return (
    <Screen>
      <T v="label">Add to</T>
      <Chips options={MEALS} value={meal} onChange={setMeal} />
      <FoodPicker
        mode="log"
        onPick={(f) => router.push({ pathname: '/food/[id]', params: { id: f.id, meal, date } })}
        onPickMany={(items) => {
          logMany(date, items.filter((i) => byId[i.fid]).map((i) => ({ food: byId[i.fid], qty: i.qty })), meal);
          showToast(`Added ${items.length} item${items.length === 1 ? '' : 's'}`);
          router.back();
        }}
        onQuickAdd={(cal) => { quickAdd(date, cal, meal); showToast(`Added ${cal} cal`); router.back(); }}
        onCustom={() => router.push({ pathname: '/custom-food', params: { meal, date } })}
      />
    </Screen>
  );
}
