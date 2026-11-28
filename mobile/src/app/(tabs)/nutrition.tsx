// Nutrition: water, a Nutrition Facts label for the day, vitamins and minerals, and weekly totals.
import { ScrollView, View } from 'react-native';

import { Bar } from '@/components/charts';
import { DateNav } from '@/components/DateNav';
import { IconDrop } from '@/components/icons';
import { Btn, Card, Note, Row, Screen, T } from '@/components/ui';
import { addDays, dateLabel, dkey, shortDate } from '@/lib/dates';
import { budget, LABEL_ROWS, labelAmt, latestWeight, NK, r1, targets, totals, VIT_ROWS, vamt, zero } from '@/lib/nutrition';
import type { Day } from '@/lib/types';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';

function FactRow({ name, amount, pct, target, color, pctColor, indent, big }: {
  name: string; amount: string; pct: number; target: string; color: string; pctColor?: string; indent?: boolean; big?: boolean;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: big ? 4 : 1, borderBottomColor: big ? c.ink : c.line }}>
      <T style={{ flex: 1, paddingLeft: indent ? 14 : 0, fontSize: big ? 18 : 14 }}>
        <T style={{ fontFamily: big ? font.displayHeavy : indent ? font.medium : font.bold, fontSize: big ? 18 : 14 }}>{name}</T> {amount}
      </T>
      <View style={{ width: 50 }}><Bar pct={pct} color={color} /></View>
      <T v="bold" style={{ width: 44, textAlign: 'right', fontSize: 14, color: pctColor ?? c.ink }}>{Math.round(pct)}%</T>
      <T muted style={{ width: 70, textAlign: 'right', fontSize: 12 }}>{target}</T>
    </View>
  );
}

function Header({ last }: { last: string }) {
  const c = useColors();
  return (
    <Row gap={8} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: c.ink }}>
      <T v="label" style={{ flex: 1 }}>Amount</T>
      <T v="label" style={{ width: 94, textAlign: 'right' }}>%</T>
      <T v="label" style={{ width: 70, textAlign: 'right' }}>{last}</T>
    </Row>
  );
}

export default function Nutrition() {
  const c = useColors();
  const data = useData();
  const date = useUI((s) => s.date);
  const k = dkey(date);
  const d: Day = data.days[k] ?? { entries: [], ex: [] };
  const t = totals(d);
  const tg = targets(data.profile, budget(data.profile, latestWeight(data)));
  const w = d.water ?? 0;

  // "This week" = the 7 days ending on the day shown. Averages count only days with food (or water) logged.
  const wk = [...Array(7)].map((_, i) => data.days[dkey(addDays(date, i - 6))]).filter(Boolean) as Day[];
  const fed = wk.filter((x) => x.entries.length);
  const sum = zero();
  for (const x of fed) { const tt = totals(x); for (const n of NK) sum[n] += tt[n]; }
  const wDays = wk.filter((x) => x.water);
  const wSum = wDays.reduce((a, x) => a + (x.water ?? 0), 0);
  const low = VIT_ROWS.filter(([, key]) => fed.length && sum[key] / fed.length < tg[key] * 0.5).map(([n]) => n);

  const weekRows: [string, string, string, string, boolean][] = [
    ...LABEL_ROWS.map(([name, key, u, kind]) => [name, fed.length ? labelAmt(sum[key] / fed.length, u) + u : '–', fed.length ? labelAmt(sum[key], u) + u : '–', `${kind === 'limit' ? '< ' : ''}${labelAmt(tg[key], u)}${u}`, kind === 'limit' && fed.length > 0 && sum[key] / fed.length > tg[key]] as [string, string, string, string, boolean]),
    ...VIT_ROWS.map(([name, key, u]) => [name, fed.length ? vamt(sum[key] / fed.length) + u : '–', fed.length ? vamt(sum[key]) + u : '–', vamt(tg[key]) + u, false] as [string, string, string, string, boolean]),
    ['Water', wDays.length ? `${r1(wSum / wDays.length)} cups` : '–', `${wSum} cups`, `${tg.water} cups`, false],
  ];

  return (
    <Screen header={<DateNav />}>
      <Card style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}><T v="h2">Water</T><T muted>{w * 8} fl oz</T></Row>
        <Row gap={16}>
          <View>
            <T style={{ fontFamily: font.displayHeavy, fontSize: 44, lineHeight: 46, color: c.protein }}>{w}</T>
            <T v="small" muted>of {tg.water} cups</T>
          </View>
          <View accessible accessibilityLabel={`${w} of ${tg.water} cups`} style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {[...Array(Math.max(tg.water, w))].map((_, i) => <View key={i} style={{ opacity: i < w ? 1 : 0.2 }}><IconDrop size={24} color={c.protein} /></View>)}
          </View>
        </Row>
        <Row>
          <Btn style={{ flex: 1 }} kind="ghost" title="− 1 cup" disabled={!w} onPress={() => data.changeWater(k, -1)} />
          <Btn style={{ flex: 1 }} title="+ 1 cup" onPress={() => data.changeWater(k, 1)} />
          <Btn style={{ flex: 1 }} kind="ghost" title="+ 16 oz" onPress={() => data.changeWater(k, 2)} />
        </Row>
      </Card>

      <Card style={{ borderWidth: 2, borderColor: c.ink, borderRadius: 14 }}>
        <T style={{ fontFamily: font.displayHeavy, fontSize: 30, lineHeight: 32 }}>Nutrition Facts</T>
        <T v="small" muted style={{ paddingBottom: 8, borderBottomWidth: 8, borderBottomColor: c.ink, marginTop: 4 }}>
          {dateLabel(date)} · {d.entries.length} item{d.entries.length === 1 ? '' : 's'} logged
        </T>
        <Header last="Target" />
        {LABEL_ROWS.map(([name, key, u, kind, ind]) => {
          const goal = tg[key], v = t[key], pct = goal ? (v / goal) * 100 : 0, over = kind === 'limit' && pct > 100;
          return (
            <FactRow key={key} name={name} amount={labelAmt(v, u) + u} pct={pct} indent={ind} big={key === 'cal'}
              target={`${kind === 'limit' ? '< ' : ''}${labelAmt(goal, u)}${u}`}
              color={over ? c.danger : kind === 'limit' ? c.muted : c.brand} pctColor={over ? c.danger : undefined} />
          );
        })}
        <T v="small" muted style={{ marginTop: 10, fontSize: 12 }}>% is how much of your daily target you’ve reached. Saturated fat, cholesterol, sodium and sugars are limits (&lt;): staying under them is the goal. Change protein, carb, fat and fiber targets under Me.</T>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><T v="h2">Vitamins & minerals</T><T muted>% Daily Value</T></Row>
        <Header last="DV" />
        {VIT_ROWS.map(([name, key, u]) => {
          const v = t[key], pct = (v / tg[key]) * 100, met = pct >= 100;
          return <FactRow key={key} name={name} amount={vamt(v) + u} pct={pct} target={vamt(tg[key]) + u} color={met ? c.ok : c.fiber} pctColor={met ? c.ok : undefined} />;
        })}
        {low.length ? <View style={{ marginTop: 10 }}><Note><T v="small" muted>Averaging under half the Daily Value this week: <T v="small" style={{ fontFamily: font.bold }}>{low.join(', ')}</T>.</T></Note></View> : null}
        <T v="small" muted style={{ marginTop: 10, fontSize: 12 }}>Daily Values are the FDA’s reference amounts for adults. Amounts are estimates from the food database. Custom foods count only the vitamins you entered for them, and quick-add calories have none.</T>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><T v="h2">This week</T><T muted>{fed.length} of 7 days logged</T></Row>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ minWidth: '100%', borderWidth: 1, borderColor: c.line, borderRadius: 12, overflow: 'hidden' }}>
            <Row gap={0} style={{ backgroundColor: c.surface2, paddingVertical: 7, paddingHorizontal: 10 }}>
              {['Nutrient', 'Avg / day', '7-day total', 'Target'].map((h, i) => <T key={h} v="label" style={{ width: i ? 86 : 130, textAlign: i ? 'right' : 'left', fontSize: 10 }}>{h}</T>)}
            </Row>
            {weekRows.map(([name, avg, tot, tgt, over]) => (
              <Row key={name} gap={0} style={{ paddingVertical: 7, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: c.line }}>
                <T v="semibold" style={{ width: 130, fontSize: 12 }}>{name}</T>
                <T style={{ width: 86, textAlign: 'right', fontSize: 12, color: over ? c.danger : c.ink }}>{avg}</T>
                <T style={{ width: 86, textAlign: 'right', fontSize: 12 }}>{tot}</T>
                <T muted style={{ width: 86, textAlign: 'right', fontSize: 12 }}>{tgt}</T>
              </Row>
            ))}
          </View>
        </ScrollView>
        <T v="small" muted style={{ marginTop: 8, fontSize: 12 }}>The 7 days ending {shortDate(date)}. Averages count only days with food (or water) logged.</T>
      </Card>
    </Screen>
  );
}
