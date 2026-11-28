// Progress: this week's calories by macro, 4-week averages, weight trend and goal.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { MacroLegend, WeekChart, WeeklySummary, WeightChart } from '@/components/charts';
import { IconCheck } from '@/components/icons';
import { Btn, Card, Row, Screen, Seg, T } from '@/components/ui';
import { addDays, dkey, fromKey, longDate, shortDate, today0, weekdayNarrow } from '@/lib/dates';
import { budget, fmt, latestWeight, r1, streak } from '@/lib/nutrition';
import { useData } from '@/store/data';
import { font, useColors } from '@/theme';

export default function Progress() {
  const c = useColors();
  const data = useData();
  const [range, setRange] = useState<'1M' | '3M' | 'All'>('3M');
  const T0 = today0();
  const p = data.profile, W = data.weights, cur = latestWeight(data);
  const b = budget(p, cur);
  const lost = p.start - cur, toGo = Math.max(0, cur - p.goal);
  const wk = W.filter((w) => fromKey(w.date) >= addDays(T0, -28));
  const rate = wk.length > 1 ? (wk[0].lb - wk[wk.length - 1].lb) / ((fromKey(wk[wk.length - 1].date).getTime() - fromKey(wk[0].date).getTime()) / 6048e5 || 1) : 0;
  const eta = rate > 0.05 ? addDays(T0, Math.round((toGo / rate) * 7)) : null;
  const recent = W.filter((w) => fromKey(w.date) >= addDays(T0, -10)).map((w) => w.lb);
  const lastMin = recent.length ? Math.min(...recent) : cur;
  const pct = Math.max(0, Math.min(100, (lost / (p.start - p.goal || 1)) * 100));
  const logged = Object.values(data.days).filter((d) => d.entries.length).length;
  const s = streak(data.days, T0);
  const from = range === '1M' ? addDays(T0, -30) : range === '3M' ? addDays(T0, -91) : new Date(0);

  const stat = (v: string, unit: string, label: string) => (
    <Card style={{ flex: 1, paddingVertical: 12 }}>
      <T style={{ fontFamily: font.displayHeavy, fontSize: 25 }}>{v}<T v="small" muted style={{ fontFamily: font.semibold }}> {unit}</T></T>
      <T v="small" muted>{label}</T>
    </Card>
  );

  return (
    <Screen header={<T v="h1" accessibilityRole="header">Progress</T>}>
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><T v="h2">Calories this week</T><T muted>Budget {fmt(b)}</T></Row>
        <WeekChart days={data.days} today={T0} budget={b} />
        <MacroLegend />
        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
          {[...Array(7)].map((_, i) => {
            const d = addDays(T0, i - 6), on = !!data.days[dkey(d)]?.entries.length;
            return (
              <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: on ? c.brand : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <IconCheck color={c.brandInk} /> : null}
                </View>
                <T v="small" muted style={{ fontSize: 11 }}>{weekdayNarrow(d)}</T>
              </View>
            );
          })}
        </Row>
        <T v="small" muted style={{ marginTop: 10 }}><T v="small" style={{ fontFamily: font.bold }}>{s}-day</T> logging streak · {logged} days logged in the last 3 months</T>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><T v="h2">Last 4 weeks</T><T muted>Daily averages</T></Row>
        <WeeklySummary days={data.days} today={T0} budget={b} />
      </Card>

      <Row gap={10}>{stat(String(r1(cur)), 'lb', 'Current weight')}{stat(`${lost >= 0 ? '−' : '+'}${r1(Math.abs(lost))}`, 'lb', `Since ${shortDate(fromKey(p.startDate))}`)}</Row>
      <Row gap={10}>{stat(String(r1(Math.max(0, rate))), 'lb/wk', 'Avg. loss, last 4 weeks')}{stat(String(r1(lastMin)), 'lb', '10-day low')}</Row>

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="h2">Weight</T>
          <View style={{ width: 150 }}><Seg options={(['1M', '3M', 'All'] as const).map((v) => ({ v, label: v }))} value={range} onChange={setRange} /></View>
        </Row>
        <WeightChart weights={W} goal={p.goal} from={from} />
        <Btn title="Record weight" onPress={() => router.push('/weight')} />
      </Card>

      <Card style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}><T v="h2">Goal: {p.goal} lb</T><T muted>{r1(toGo)} lb to go</T></Row>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={{ height: 10, borderRadius: 5, backgroundColor: c.surface2, overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: c.brand, borderRadius: 5 }} />
        </View>
        <T v="small" muted>
          {Math.round(pct)}% of the way from {p.start} lb.
          {eta ? <T v="small"> At your current pace you’ll reach {p.goal} lb around <T v="small" style={{ fontFamily: font.bold }}>{longDate(eta)}, {eta.getFullYear()}</T>.</T> : null}
        </T>
      </Card>
    </Screen>
  );
}
