import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { T } from '@/components/ui';
import { addDays, dkey, fromKey, shortDate, weekdayShort } from '@/lib/dates';
import { fmt, splitCal, totals, weeks } from '@/lib/nutrition';
import type { Day, WeighIn } from '@/lib/types';
import { font, macroColor, useColors } from '@/theme';

/** Big calorie ring. */
export function Ring({ eaten, total, size = 148 }: { eaten: number; total: number; size?: number }) {
  const c = useColors();
  const R = 62, C = 2 * Math.PI * R, over = eaten > total, pct = Math.min(1, total ? eaten / total : 0);
  return (
    <Svg width={size} height={size} viewBox="0 0 148 148" style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={74} cy={74} r={R} fill="none" stroke={c.surface2} strokeWidth={14} />
      <Circle cx={74} cy={74} r={R} fill="none" stroke={over ? c.danger : c.brand} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={C * (1 - pct)} />
    </Svg>
  );
}

export function MiniRing({ name, value, goal, color }: { name: string; value: number; goal: number; color: string }) {
  const c = useColors();
  const R = 26, C = 2 * Math.PI * R, pct = Math.min(1, goal ? value / goal : 0), diff = Math.round(value - goal);
  return (
    <View accessible accessibilityLabel={`${name}: ${Math.round(value)} of ${goal} grams`}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface2, borderRadius: 16, padding: 10, minWidth: 0 }}>
      <View style={{ width: 58, height: 58 }}>
        <Svg width={58} height={58} viewBox="0 0 64 64" style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={32} cy={32} r={R} fill="none" stroke={c.surface} strokeWidth={7} />
          <Circle cx={32} cy={32} r={R} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={C * (1 - pct)} />
        </Svg>
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: font.displayHeavy, fontSize: 15, lineHeight: 16 }}>{Math.abs(diff)}</T>
          <T muted style={{ fontSize: 10 }}>{diff >= 0 ? 'over' : 'left'}</T>
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="label" color={color}>{name}</T>
        <T v="bold" style={{ fontSize: 16 }}>{Math.round(value)}g</T>
        <T v="small" muted style={{ fontSize: 12 }}>of {goal}g goal</T>
      </View>
    </View>
  );
}

export function Bar({ pct, color, height = 6 }: { pct: number; color: string; height?: number }) {
  const c = useColors();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: c.surface2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export function MacroLegend({ budgetLabel = 'Budget' }: { budgetLabel?: string }) {
  const c = useColors();
  const item = (label: string, color?: string) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {color ? <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
        : <View style={{ width: 14, borderTopWidth: 2, borderStyle: 'dashed', borderColor: c.muted }} />}
      <T v="small" muted style={{ fontSize: 12 }}>{label}</T>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, marginTop: 8 }}>
      {item('Protein', c.protein)}{item('Carbs', c.carbs)}{item('Fiber', c.fiber)}{item('Fat', c.fat)}{item(budgetLabel)}
    </View>
  );
}

type BarData = { label: string; sub?: string; cal: number; parts: { key: 'p' | 'c' | 'fib' | 'f'; cal: number }[]; strong?: boolean };

/** Stacked calorie bars split by macro source, with a dashed budget line. */
function StackedBars({ bars, budget, height, labelRows }: { bars: BarData[]; budget: number; height: number; labelRows: number }) {
  const c = useColors();
  const w = 340, B = labelRows * 14 + 6, Tp = 18, L = 4, R = 4;
  const max = Math.max(budget * 1.25, ...bars.map((b) => b.cal));
  const bw = (w - L - R) / bars.length, plotH = height - Tp - B;
  const Y = (v: number) => Tp + (1 - v / max) * plotH;
  const bwInner = bw * (bars.length > 5 ? 0.6 : 0.56);
  return (
    <View style={{ width: '100%', aspectRatio: w / height }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${height}`}>
        <Defs>
          {bars.map((b, i) => (
            <ClipPath key={i} id={`clip${bars.length}-${i}`}>
              <Rect x={L + i * bw + (bw - bwInner) / 2} y={Y(b.cal)} width={bwInner} height={Math.max(0, height - B - Y(b.cal))} rx={5} />
            </ClipPath>
          ))}
        </Defs>
        {bars.map((b, i) => {
          const x = L + i * bw + (bw - bwInner) / 2, cx = x + bwInner / 2;
          let y = height - B;
          return (
            <G key={i}>
              {b.cal ? (
                <G clipPath={`url(#clip${bars.length}-${i})`}>
                  {b.parts.map((p) => {
                    const sh = (p.cal / max) * plotH;
                    y -= sh;
                    return <Rect key={p.key} x={x} y={y} width={bwInner} height={sh} fill={macroColor(c, p.key)} />;
                  })}
                </G>
              ) : <Rect x={x} y={height - B - 4} width={bwInner} height={4} rx={2} fill={c.surface2} />}
              {b.cal ? <SvgText x={cx} y={Y(b.cal) - 5} textAnchor="middle" fontSize={10} fontFamily={font.semibold} fill={b.cal > budget ? c.danger : c.ink}>{fmt(b.cal)}</SvgText> : null}
              <SvgText x={cx} y={height - B + 14} textAnchor="middle" fontSize={10} fontFamily={b.strong ? font.semibold : font.body} fill={b.strong ? c.ink : c.muted}>{b.label}</SvgText>
              {b.sub ? <SvgText x={cx} y={height - B + 28} textAnchor="middle" fontSize={10} fontFamily={font.body} fill={c.muted}>{b.sub}</SvgText> : null}
            </G>
          );
        })}
        <Line x1={L} x2={w - R} y1={Y(budget)} y2={Y(budget)} stroke={c.ink} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="4 4" />
      </Svg>
    </View>
  );
}

/** Last 7 days of food calories, each bar split by macro. */
export function WeekChart({ days, today, budget }: { days: Record<string, Day>; today: Date; budget: number }) {
  const bars: BarData[] = [...Array(7)].map((_, i) => {
    const d = addDays(today, i - 6), t = totals(days[dkey(d)]);
    return { label: weekdayShort(d), cal: t.cal, parts: splitCal(t) };
  });
  return <StackedBars bars={bars} budget={budget} height={170} labelRows={1} />;
}

/** Average daily calories for each of the last 4 weeks, plus a table of averages. */
export function WeeklySummary({ days, today, budget }: { days: Record<string, Day>; today: Date; budget: number }) {
  const c = useColors();
  const W = weeks(days, today);
  const bars: BarData[] = W.map((x) => ({ label: x.current ? 'This week' : shortDate(x.start), sub: `${x.logged}/7 days`, cal: x.avg.cal, parts: splitCal(x.avg), strong: x.current }));
  const range = (s: Date, e: Date) => `${shortDate(s)}–${s.getMonth() === e.getMonth() ? e.getDate() : shortDate(e)}`;
  const cols = ['Week', 'Cal', 'Prot', 'Carb', 'Fat', 'Fib', '±Bud'];
  const widths = [76, 46, 38, 40, 34, 32, 50];
  return (
    <View>
      <StackedBars bars={bars} budget={budget} height={176} labelRows={2} />
      <MacroLegend budgetLabel={`Budget ${fmt(budget)}`} />
      <View style={{ marginTop: 12, borderWidth: 1, borderColor: c.line, borderRadius: 12, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', backgroundColor: c.surface2, paddingVertical: 7, paddingHorizontal: 8 }}>
          {cols.map((h, i) => <T key={h} v="label" style={{ width: widths[i], flexGrow: i === 0 ? 1 : 0, textAlign: i ? 'right' : 'left', fontSize: 10 }}>{h}</T>)}
        </View>
        {[...W].reverse().map((x) => {
          const diff = x.avg.cal - x.avg.ex - budget;
          const cells = x.logged
            ? [fmt(x.avg.cal), `${Math.round(x.avg.p)}g`, `${Math.round(x.avg.c)}g`, `${Math.round(x.avg.f)}g`, `${Math.round(x.avg.fib)}g`, `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}`]
            : ['–', '–', '–', '–', '–', '–'];
          return (
            <View key={x.start.toISOString()} style={{ flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 8, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: x.current ? c.brandSoft : 'transparent' }}>
              <T v="semibold" style={{ width: widths[0], flexGrow: 1, fontSize: 12 }}>{range(x.start, x.end)}</T>
              {cells.map((v, i) => (
                <T key={i} style={{ width: widths[i + 1], textAlign: 'right', fontSize: 12, color: i === 5 && x.logged ? (diff > 0 ? c.danger : c.ok) : c.ink }}>{v}</T>
              ))}
            </View>
          );
        })}
      </View>
      <T v="small" muted style={{ marginTop: 8, fontSize: 12 }}>Weeks are rolling 7-day periods ending today. Averages count only days with food logged. ±Bud is food minus exercise, compared with your daily budget.</T>
    </View>
  );
}

export function WeightChart({ weights, goal, from }: { weights: WeighIn[]; goal: number; from: Date }) {
  const c = useColors();
  const pts = weights.filter((w) => fromKey(w.date) >= from);
  if (pts.length < 2) return <T muted>Record at least two weigh-ins to see a trend.</T>;
  const w = 340, h = 170, L = 34, R = 10, Tp = 10, B = 22;
  const xs = pts.map((p) => fromKey(p.date).getTime()), ys = pts.map((p) => p.lb);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys, goal) - 2, y1 = Math.max(...ys) + 2;
  const X = (t: number) => L + ((t - x0) / (x1 - x0 || 1)) * (w - L - R);
  const Y = (v: number) => Tp + ((y1 - v) / (y1 - y0)) * (h - Tp - B);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(p.lb).toFixed(1)}`).join('');
  const ticks = [y0 + 1, (y0 + y1) / 2, y1 - 1].map(Math.round);
  const last = pts[pts.length - 1];
  return (
    <View style={{ width: '100%', aspectRatio: w / h }} accessible accessibilityLabel={`Weight trend from ${pts[0].lb} to ${last.lb} pounds`}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <LinearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.brand} stopOpacity={0.25} /><Stop offset="1" stopColor={c.brand} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {ticks.map((v) => (
          <G key={v}>
            <Line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke={c.line} strokeWidth={1} />
            <SvgText x={L - 6} y={Y(v) + 3} textAnchor="end" fontSize={10} fill={c.muted} fontFamily={font.body}>{v}</SvgText>
          </G>
        ))}
        <Line x1={L} x2={w - R} y1={Y(goal)} y2={Y(goal)} stroke={c.accent} strokeWidth={1.5} strokeDasharray="4 4" />
        <SvgText x={w - R} y={Y(goal) - 5} textAnchor="end" fontSize={10} fill={c.ink} fontFamily={font.semibold}>Goal {goal}</SvgText>
        <Path d={`${line}L${X(x1)},${h - B}L${X(x0)},${h - B}Z`} fill="url(#wg)" />
        <Path d={line} fill="none" stroke={c.brand} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={X(x1)} cy={Y(last.lb)} r={5} fill={c.brand} stroke={c.surface} strokeWidth={2.5} />
        <SvgText x={L} y={h - 6} fontSize={10} fill={c.muted} fontFamily={font.body}>{shortDate(fromKey(pts[0].date))}</SvgText>
        <SvgText x={w - R} y={h - 6} textAnchor="end" fontSize={10} fill={c.muted} fontFamily={font.body}>{shortDate(fromKey(last.date))}</SvgText>
      </Svg>
    </View>
  );
}
