// Food detail: choose an amount (servings, grams or ounces) and a meal, then log it.
// Also used to edit or delete something already logged (id = "entry", with an entry param).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { IconStar } from '@/components/icons';
import { Btn, Card, Chip, Chips, Field, IconBtn, Note, Row, Screen, Seg, Stepper, T } from '@/components/ui';
import { dkey, today0 } from '@/lib/dates';
import { defaultMeal, fmt, mealLabel, MEALS, qtyLabel, r1, toQty } from '@/lib/nutrition';
import type { Food, MealSlot, NutrientKey, Unit } from '@/lib/types';
import { useCatalog, useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { useColors } from '@/theme';

export default function FoodDetail() {
  const c = useColors();
  const params = useLocalSearchParams<{ id: string; meal?: MealSlot; entry?: string; date?: string }>();
  const date = params.date ?? dkey(today0());
  const { byId } = useCatalog();
  const data = useData();
  const showToast = useUI((s) => s.showToast);
  const entry = params.entry ? data.days[date]?.entries.find((e) => e.id === params.entry) : undefined;
  // When editing, show the logged snapshot (so a later recipe edit doesn't change what you ate).
  const food: Food | undefined = useMemo(
    () => (entry ? { ...entry, id: entry.fid, k: [], servings: entry.recipeServings } as Food : byId[params.id]),
    [entry, byId, params.id],
  );

  const [qty, setQty] = useState(entry?.qty ?? 1);
  const [unit, setUnit] = useState<Unit>(entry?.unit?.u ?? 'serv');
  const [amt, setAmt] = useState(entry?.unit?.amt ?? 0);
  const [meal, setMeal] = useState<MealSlot>(entry?.meal ?? params.meal ?? defaultMeal());

  if (!food) {
    return <Screen><T muted>This food is no longer available.</T><Btn title="Close" onPress={() => router.back()} /></Screen>;
  }
  const fav = data.favorites.includes(food.id);
  const canFav = !!byId[food.id];
  const x = (n: NutrientKey) => (food[n] || 0) * qty;
  const desc = unit === 'serv' ? `${qtyLabel(r1(qty))} × ${food.serving}` : `${r1(amt)} ${unit}`;
  const rs = food.servings ?? 1;

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    if (u === 'serv') setQty(Math.max(0.25, Math.round(qty * 4) / 4));
    else {
      const a = u === 'g' ? Math.round(qty * (food.g ?? 0)) : r1((qty * (food.g ?? 0)) / 28.35);
      setAmt(a);
      setQty(toQty(food, u, a));
    }
    setUnit(u);
  };
  const setAmount = (a: number) => { setAmt(a); setQty(toQty(food, unit, a)); };
  const unitPayload = unit === 'serv' ? undefined : { u: unit, amt };

  const save = () => {
    if (!(qty > 0)) return;
    if (entry) {
      data.updateEntry(date, entry.id, { qty, meal, unit: unitPayload });
      showToast('Saved');
    } else {
      data.logFood(date, food, qty, meal, unitPayload);
      showToast(`Added ${food.name}`);
    }
    router.dismissAll();
  };

  return (
    <Screen>
      <Stack.Screen options={{
        title: food.name,
        headerRight: canFav ? () => (
          <IconBtn size={34} active={fav} label={fav ? 'Remove from favorites' : 'Add to favorites'} onPress={() => data.toggleFavorite(food.id)}>
            <IconStar color={fav ? c.accent : c.muted} filled={fav} />
          </IconBtn>
        ) : undefined,
      }} />

      <View>
        <T v="big">{fmt(x('cal'))}</T>
        <T muted>calories · {desc}</T>
      </View>
      <Row gap={8}>
        {(['p', 'c', 'f', 'fib'] as const).map((k) => (
          <Card key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12 }}>
            <T v="h3" color={{ p: c.protein, c: c.carbs, f: c.fat, fib: c.fiber }[k]}>{r1(x(k))}g</T>
            <T v="small" muted style={{ fontSize: 11 }}>{{ p: 'Protein', c: 'Carbs', f: 'Fat', fib: 'Fiber' }[k]}</T>
          </Card>
        ))}
      </Row>
      <T v="small" muted>
        Sugars {r1(x('sug'))}g · Sat. fat {r1(x('sat'))}g · Sodium {fmt(x('sod'))}mg · Cholesterol {fmt(x('chol'))}mg
      </T>

      {food.g ? (
        <Seg options={[{ v: 'serv' as Unit, label: 'Servings' }, { v: 'g' as Unit, label: 'Grams' }, { v: 'oz' as Unit, label: 'Ounces' }]} value={unit} onChange={switchUnit} />
      ) : null}
      {unit === 'serv' ? (
        <View style={{ gap: 10 }}>
          <Stepper label="servings" value={qtyLabel(r1(qty))} onMinus={() => setQty(Math.max(0.25, Math.round((qty - 0.25) * 4) / 4))} onPlus={() => setQty(Math.round((qty + 0.25) * 4) / 4)} />
          <Chips options={[0.5, 1, 1.5, 2, 3].map((v) => [v, qtyLabel(v)] as [number, string])} value={qty} onChange={setQty} />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Row>
            <View style={{ width: 120 }}>
              <Field key={unit} defaultValue={String(amt)} keyboardType="decimal-pad" accessibilityLabel={`Amount in ${unit === 'g' ? 'grams' : 'ounces'}`}
                onChangeText={(s) => setAmount(Math.max(0, parseFloat(s) || 0))} style={{ fontSize: 20 }} />
            </View>
            <T v="semibold" muted>{unit}</T>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(unit === 'g' ? [50, 100, 150, 200, 250] : [1, 2, 4, 6, 8]).map((v) => <Chip key={v} title={`${v} ${unit}`} active={amt === v} onPress={() => setAmount(v)} />)}
          </View>
        </View>
      )}

      {food.isMeal && food.items ? (
        <Note>
          <T v="bold" style={{ fontSize: 14 }}>Includes{rs > 1 ? ` (whole recipe, makes ${rs} servings)` : ''}</T>
          {food.items.map((it, i) => (
            <T key={i} v="small" muted>{qtyLabel(it.qty)} × {it.serving ?? byId[it.fid]?.serving} {it.name ?? byId[it.fid]?.name}</T>
          ))}
        </Note>
      ) : <T v="small" muted>Serving: {food.serving}{food.g ? ` (${food.g} g)` : ''}</T>}

      <T v="label">Meal</T>
      <Chips options={MEALS} value={meal} onChange={setMeal} />

      {entry ? (
        <Row>
          <Btn style={{ flex: 1 }} kind="danger" title="Delete" onPress={() => { data.deleteEntry(date, entry.id); showToast(`Removed ${entry.name}`); router.dismissAll(); }} />
          <Btn style={{ flex: 1 }} title="Save" onPress={save} disabled={!(qty > 0)} />
        </Row>
      ) : (
        <Btn title={`Add to ${mealLabel(meal)}`} onPress={save} disabled={!(qty > 0)} />
      )}
    </Screen>
  );
}
