// Create or edit a saved meal / recipe. Ingredients come from search, scan, photo or a custom food.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Btn, Card, Empty, Field, ListRow, Note, Row, Screen, Stepper, T } from '@/components/ui';
import { fmt, mealTotals, qtyLabel, r1 } from '@/lib/nutrition';
import { useCatalog, useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { useColors } from '@/theme';

export default function MealBuilder() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const meals = useData((s) => s.meals);
  const saveMeal = useData((s) => s.saveMeal);
  const deleteMeal = useData((s) => s.deleteMeal);
  const { byId } = useCatalog();
  const draft = useUI((s) => s.draft);
  const setDraft = useUI((s) => s.setDraft);
  const showToast = useUI((s) => s.showToast);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  // Start a fresh draft each time this screen opens (from the saved meal when editing).
  useEffect(() => {
    const m = id ? meals.find((x) => x.id === id) : undefined;
    setDraft(m ? { id: m.id, name: m.name, servings: m.servings, items: m.items.filter((it) => byId[it.fid]).map((it) => ({ ...it })) } : { name: '', servings: 1, items: [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const items = draft.items.filter((it) => byId[it.fid]);
  const n = Math.max(1, draft.servings || 1);
  const tot = mealTotals(items, byId);
  const per = (k: keyof typeof tot) => tot[k] / n;
  const setQty = (i: number, q: number) => setDraft({ ...draft, items: draft.items.map((it, j) => (j === i ? { ...it, qty: Math.max(0.25, Math.round(q * 4) / 4) } : it)) });

  const save = () => {
    const name = draft.name.trim();
    if (!name) return setErr('Give the meal a name.');
    if (!items.length) return setErr('Add at least one ingredient.');
    saveMeal({ id: draft.id, name, servings: n, items });
    showToast(`Saved ${name}`);
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: draft.id ? 'Edit meal' : 'Create a meal' }} />
      <Field label="Meal name" placeholder="PB&J sandwich" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
      <T v="label">Ingredients</T>
      <Card pad={false}>
        {items.length ? items.map((it, i) => {
          const f = byId[it.fid];
          return (
            <ListRow key={`${it.fid}-${i}`} first={i === 0} title={f.name} sub={`${f.serving} each · ${fmt(f.cal * it.qty)} cal`}
              after={
                <Row gap={6}>
                  <Stepper small label={f.name} value={qtyLabel(it.qty)} onMinus={() => setQty(i, it.qty - 0.25)} onPlus={() => setQty(i, it.qty + 0.25)} />
                  <Btn kind="danger" small title="×" onPress={() => setDraft({ ...draft, items: draft.items.filter((_, j) => j !== i) })} />
                </Row>
              } />
          );
        }) : <Empty>No ingredients yet. Add bread, spreads, toppings, anything in the meal.</Empty>}
      </Card>
      <Btn kind="ghost" title="+ Add ingredient" onPress={() => router.push('/meal-builder/ingredient')} />

      <Row gap={12}>
        <View style={{ width: 96 }}>
          <Field label="Servings" keyboardType="number-pad" value={String(draft.servings || '')}
            onChangeText={(s) => setDraft({ ...draft, servings: Math.max(0, Math.round(parseFloat(s) || 0)) })} />
        </View>
        <T v="small" muted style={{ flex: 1, marginTop: 18 }}>How many servings this makes. Use more than 1 for batch cooking; you log one serving at a time.</T>
      </Row>

      <View>
        <T v="big" style={{ fontSize: 34 }}>{fmt(per('cal'))}</T>
        <T muted>{n > 1 ? `calories per serving · ${fmt(tot.cal)} for the whole recipe` : 'calories per meal'}</T>
      </View>
      <Row gap={8}>
        {(['p', 'c', 'f', 'fib'] as const).map((k) => (
          <Card key={k} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12 }}>
            <T v="h3" color={{ p: c.protein, c: c.carbs, f: c.fat, fib: c.fiber }[k]}>{r1(per(k))}g</T>
            <T v="small" muted style={{ fontSize: 11 }}>{{ p: 'Protein', c: 'Carbs', f: 'Fat', fib: 'Fiber' }[k]}</T>
          </Card>
        ))}
      </Row>
      <T v="small" muted>Sugars {r1(per('sug'))}g · Sat. fat {r1(per('sat'))}g · Sodium {fmt(per('sod'))}mg · Cholesterol {fmt(per('chol'))}mg</T>

      {err ? <T color={c.danger}>{err}</T> : null}
      <Btn title="Save meal" onPress={save} />
      {draft.id ? (confirmDel ? (
        <Note>
          <T v="semibold">Delete “{draft.name}”? Days you already logged keep it.</T>
          <Row style={{ marginTop: 10 }}>
            <Btn style={{ flex: 1 }} kind="ghost" title="Keep it" onPress={() => setConfirmDel(false)} />
            <Btn style={{ flex: 1 }} kind="dangerSolid" title="Delete meal" onPress={() => { deleteMeal(draft.id!); showToast(`Deleted ${draft.name}`); router.back(); }} />
          </Row>
        </Note>
      ) : <Btn kind="danger" title="Delete meal" onPress={() => setConfirmDel(true)} />) : null}
    </Screen>
  );
}
