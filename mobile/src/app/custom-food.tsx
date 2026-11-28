// Custom food from a nutrition label. Optional: serving weight (for grams/ounces) and vitamins & minerals.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Btn, Field, Row, Screen, T } from '@/components/ui';
import { VIT_ROWS, zero } from '@/lib/nutrition';
import type { MealSlot, NutrientKey } from '@/lib/types';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';

const MAIN: [NutrientKey, string][] = [
  ['cal', 'Calories'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fat (g)'], ['fib', 'Fiber (g)'],
  ['sug', 'Sugars (g)'], ['sat', 'Saturated fat (g)'], ['sod', 'Sodium (mg)'], ['chol', 'Cholesterol (mg)'],
];

export default function CustomFood() {
  const c = useColors();
  const params = useLocalSearchParams<{ forMeal?: string; meal?: MealSlot; date?: string }>();
  const addCustomFood = useData((s) => s.addCustomFood);
  const addToDraft = useUI((s) => s.addToDraft);
  const showToast = useUI((s) => s.showToast);
  const [name, setName] = useState('');
  const [serving, setServing] = useState('');
  const [vals, setVals] = useState<Record<string, string>>({});
  const [showVit, setShowVit] = useState(false);
  const [err, setErr] = useState('');
  const num = (k: string) => Math.max(0, parseFloat(vals[k] ?? '') || 0);

  const field = (k: string, label: string, placeholder = '0') => (
    <View key={k} style={{ width: '48%' }}>
      <Field label={label} placeholder={placeholder} keyboardType="decimal-pad" value={vals[k] ?? ''} onChangeText={(v) => setVals({ ...vals, [k]: v })} />
    </View>
  );

  const save = () => {
    if (!name.trim() || !(vals.cal ?? '').trim()) return setErr('Enter at least a name and calories.');
    const nutrients = zero();
    for (const [k] of MAIN) nutrients[k] = num(k);
    for (const [, k] of VIT_ROWS) nutrients[k] = num(k);
    const g = num('g');
    const food = { ...nutrients, name: name.trim(), serving: serving.trim() || '1 serving', ...(g > 0 ? { g } : {}) };
    const id = addCustomFood(food);
    showToast(`Saved ${food.name}`);
    if (params.forMeal) {
      addToDraft([{ fid: id, qty: 1 }]);
      router.back();
    } else {
      // Go straight to choosing the amount to log.
      router.replace({ pathname: '/food/[id]', params: { id, meal: params.meal, date: params.date } });
    }
  };

  return (
    <Screen>
      <Field label="Name" placeholder="Brioche bread" value={name} onChangeText={setName} />
      <Field label="Serving size" placeholder="1 slice" value={serving} onChangeText={setServing} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {MAIN.map(([k, l]) => field(k, l))}
        {field('g', 'Serving weight (g)', 'optional')}
      </View>
      <T v="small" muted>Add the serving weight to log this food in grams or ounces.</T>

      <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showVit }} onPress={() => setShowVit(!showVit)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bold">Vitamins & minerals <T muted style={{ fontFamily: font.body }}>(optional)</T></T>
            <T muted>{showVit ? '▲' : '▼'}</T>
          </Row>
        </Pressable>
        {showVit ? (
          <>
            <T v="small" muted>Copy these from the label if it lists them. Labels often give a % Daily Value; enter the amount, or leave blank to count as 0.</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
              {VIT_ROWS.map(([n, k, u]) => field(k, `${n} (${u})`))}
            </View>
          </>
        ) : null}
      </View>

      {err ? <T color={c.danger}>{err}</T> : null}
      <Btn title={params.forMeal ? 'Save and add to meal' : 'Save food'} onPress={save} />
    </Screen>
  );
}
