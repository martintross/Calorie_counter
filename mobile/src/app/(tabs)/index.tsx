// Today: calorie budget, protein and fiber rings, every meal, water, exercise and saved meals.
import { router } from 'expo-router';
import { View } from 'react-native';

import { Bar, MiniRing, Ring } from '@/components/charts';
import { DateNav } from '@/components/DateNav';
import { IconCopy, IconDrop, IconPlus } from '@/components/icons';
import { Btn, Card, Dot, Empty, ListRow, Pill, Row, Screen, Stepper, T } from '@/components/ui';
import { addDays, dkey, today0 } from '@/lib/dates';
import { budget, entryDesc, fmt, latestWeight, MEALS, targets, totals } from '@/lib/nutrition';
import type { Day } from '@/lib/types';
import { useCatalog, useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';


export default function Today() {
  const c = useColors();
  const date = useUI((s) => s.date);
  const k = dkey(date);
  const data = useData();
  const { byId } = useCatalog();
  const showToast = useUI((s) => s.showToast);
  const copied = (n: number, where = '') => showToast(`Copied ${n} item${n === 1 ? '' : 's'}${where}`);
  const d: Day = data.days[k] ?? { entries: [], ex: [] };
  const prev = data.days[dkey(addDays(date, -1))];
  const isToday = k === dkey(today0());
  const t = totals(d);
  const b = budget(data.profile, latestWeight(data));
  const tg = targets(data.profile, b);
  const left = b + t.ex - t.cal;

  const openEntry = (id: string) => router.push({ pathname: '/food/[id]', params: { id: 'entry', entry: id, date: k } });

  return (
    <Screen header={<DateNav />}>
      <Card style={{ gap: 14 }}>
        <Row gap={16}>
          <View style={{ width: 148, height: 148 }}>
            <Ring eaten={t.cal} total={b + t.ex} />
            <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: font.displayHeavy, fontSize: 34, lineHeight: 36, color: left < 0 ? c.danger : c.ink }}>{fmt(Math.abs(left))}</T>
              <T v="small" muted>{left < 0 ? 'cal over' : 'cal left'}</T>
            </View>
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            {[['Budget', fmt(b)], ['Food', `− ${fmt(t.cal)}`], ['Exercise', `+ ${fmt(t.ex)}`]].map(([l, v]) => (
              <Row key={l} style={{ justifyContent: 'space-between' }}><T muted>{l}</T><T v="bold">{v}</T></Row>
            ))}
            <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 }}>
              <T>{left < 0 ? 'Over' : 'Left'}</T><T v="bold" color={left < 0 ? c.danger : c.brand}>{fmt(Math.abs(left))}</T>
            </Row>
          </View>
        </Row>
        <Row gap={10}>
          <MiniRing name="Protein" value={t.p} goal={tg.p} color={c.protein} />
          <MiniRing name="Fiber" value={t.fib} goal={tg.fib} color={c.fiber} />
        </Row>
        <Row gap={10}>
          {([['Carbs', t.c, tg.c, c.carbs], ['Fat', t.f, tg.f, c.fat]] as const).map(([name, v, goal, col]) => (
            <View key={name} style={{ flex: 1, gap: 5 }}>
              <T v="small" style={{ fontFamily: font.semibold, fontSize: 12 }}>{name}</T>
              <Bar pct={(v / goal) * 100} color={col} />
              <T v="small" muted style={{ fontSize: 12 }}>{Math.round(v)} / {goal}g</T>
            </View>
          ))}
        </Row>
      </Card>

      {MEALS.map(([m, label]) => {
        const es = d.entries.filter((e) => e.meal === m);
        const sum = es.reduce((a, e) => a + e.cal * e.qty, 0);
        const canCopy = prev?.entries.some((e) => e.meal === m);
        return (
          <Card key={m} pad={false}>
            <Row style={{ justifyContent: 'space-between', padding: 16, paddingBottom: 10 }}>
              <Row gap={8} style={{ flexShrink: 1 }}>
                <T v="h2">{label}</T>
                {es.length ? <T v="small" muted>{fmt(sum)} cal</T> : null}
              </Row>
              <Row gap={6}>
                {canCopy ? (
                  <Pill alt title={isToday ? 'Yesterday' : 'Day before'} icon={<IconCopy color={c.muted} />}
                    accessibilityLabel={`Copy ${label.toLowerCase()} from ${isToday ? 'yesterday' : 'the day before'}`}
                    onPress={() => copied(data.copyEntries(dkey(addDays(date, -1)), k, m))} />
                ) : null}
                <Pill title="Add" icon={<IconPlus color={c.brand} />} accessibilityLabel={`Add to ${label}`}
                  onPress={() => router.push({ pathname: '/log', params: { meal: m } })} />
              </Row>
            </Row>
            {es.length ? es.map((e) => (
              <ListRow key={e.id} title={e.name} sub={entryDesc(e)} right={fmt(e.cal * e.qty)} star={data.favorites.includes(e.fid)}
                left={<Dot name={e.name} accent={e.isMeal} />} onPress={() => openEntry(e.id)} />
            )) : <Empty>{`Nothing logged for ${label.toLowerCase()} yet.`}</Empty>}
            {m === 'drinks' ? (
              <Row gap={10} style={{ paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.line }}>
                <IconDrop color={c.protein} />
                <T style={{ flex: 1 }}><T v="bold">Water </T><T muted>{d.water ?? 0} of {tg.water} cups</T></T>
                <Stepper small label="water" value="" onMinus={() => data.changeWater(k, -1)} onPlus={() => data.changeWater(k, 1)} />
              </Row>
            ) : null}
          </Card>
        );
      })}

      <Card pad={false}>
        <Row style={{ justifyContent: 'space-between', padding: 16, paddingBottom: 10 }}>
          <Row gap={8}><T v="h2">Exercise</T>{t.ex ? <T v="small" muted>+{fmt(t.ex)} cal</T> : null}</Row>
          <Pill title="Add" icon={<IconPlus color={c.brand} />} accessibilityLabel="Add exercise" onPress={() => router.push('/exercise')} />
        </Row>
        {d.ex.length ? d.ex.map((x) => (
          <ListRow key={x.id} title={x.name} right={`+${fmt(x.cal)}`} left={<Dot name={x.name} accent />}
            after={<Btn kind="danger" small title="Remove" onPress={() => data.removeExercise(k, x.id)} />} />
        )) : <Empty>Exercise adds calories back to your budget.</Empty>}
      </Card>

      <Card pad={false}>
        <Row style={{ justifyContent: 'space-between', padding: 16, paddingBottom: 10 }}>
          <T v="h2">My meals</T>
          <Pill title="Create" icon={<IconPlus color={c.brand} />} accessibilityLabel="Create a meal" onPress={() => router.push('/meal-builder')} />
        </Row>
        {data.meals.length ? data.meals.map((m) => {
          const f = byId[m.id];
          if (!f) return null;
          return (
            <ListRow key={m.id} title={m.name} left={<Dot name={m.name} accent />}
              sub={`${f.items?.length ?? 0} items · ${fmt(f.cal)} cal${(f.servings ?? 1) > 1 ? ` per serving · makes ${f.servings}` : ''}`}
              onPress={() => router.push({ pathname: '/food/[id]', params: { id: m.id, date: k } })}
              after={<Pill alt title="Edit" onPress={() => router.push({ pathname: '/meal-builder', params: { id: m.id } })} />} />
          );
        }) : <Empty>Save foods you eat together, like a sandwich or a smoothie, and log them in one tap.</Empty>}
      </Card>

      {!isToday && d.entries.length ? (
        <Btn kind="ghost" title="Copy this whole day to today" icon={<IconCopy color={c.ink} />} onPress={() => copied(data.copyEntries(k, dkey(today0())), ' to today')} />
      ) : null}
    </Screen>
  );
}
