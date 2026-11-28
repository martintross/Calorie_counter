// History: every logged day in the last 3 months, with a button to copy a day’s food to today.
import { router } from 'expo-router';

import { IconCopy } from '@/components/icons';
import { Card, ListRow, Pill, Screen, T } from '@/components/ui';
import { addDays, dateLabel, dkey, shortDate, today0 } from '@/lib/dates';
import { budget, fmt, KEEP_DAYS, latestWeight, totals } from '@/lib/nutrition';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { useColors } from '@/theme';

export default function History() {
  const c = useColors();
  const data = useData();
  const setDate = useUI((s) => s.setDate);
  const showToast = useUI((s) => s.showToast);
  const T0 = today0();
  const b = budget(data.profile, latestWeight(data));
  const rows = [];
  for (let i = 0; i < KEEP_DAYS; i++) {
    const d = addDays(T0, -i), k = dkey(d), day = data.days[k];
    if (!day?.entries.length) continue;
    const t = totals(day), diff = b - (t.cal - t.ex);
    rows.push(
      <ListRow key={k} first={!rows.length}
        title={`${dateLabel(d)}${i > 1 ? `, ${shortDate(d)}` : ''}`}
        sub={`${fmt(t.cal)} food · ${fmt(t.ex)} exercise · ${Math.round(t.p)}g protein`}
        right={`${diff < 0 ? '+' : '−'}${fmt(Math.abs(diff))}`}
        onPress={() => { setDate(d); router.navigate('/'); }}
        after={i > 0 ? <Pill alt title="" icon={<IconCopy color={c.muted} />} accessibilityLabel={`Copy ${dateLabel(d)} to today`} onPress={() => { const n = data.copyEntries(k, dkey(T0)); showToast(`Copied ${n} item${n === 1 ? '' : 's'} to today`); }} /> : undefined} />,
    );
  }
  return (
    <Screen header={<T v="h1" accessibilityRole="header">History</T>}>
      <T muted>The last 3 months. Older days are removed automatically. The number on the right is how far under (−) or over (+) budget you finished. Tap the copy button to add a day’s food to today.</T>
      <Card pad={false}>{rows.length ? rows : <T muted style={{ padding: 16 }}>No days logged yet.</T>}</Card>
    </Screen>
  );
}
