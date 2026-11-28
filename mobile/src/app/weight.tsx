import { router } from 'expo-router';
import { useState } from 'react';

import { Btn, Field, Screen, T } from '@/components/ui';
import { latestWeight, r1 } from '@/lib/nutrition';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';
import { useColors } from '@/theme';

export default function RecordWeight() {
  const c = useColors();
  const data = useData();
  const showToast = useUI((s) => s.showToast);
  const [v, setV] = useState(String(latestWeight(data)));
  const n = parseFloat(v);
  const ok = n > 50 && n < 800;
  return (
    <Screen>
      <Field label="Today's weight (lb)" keyboardType="decimal-pad" value={v} onChangeText={setV} autoFocus style={{ fontSize: 28 }} />
      {!ok && v.trim() ? <T color={c.danger}>Enter a weight between 50 and 800 lb.</T> : null}
      <Btn title="Save" disabled={!ok} onPress={() => { data.recordWeight(n); showToast(`Recorded ${r1(n)} lb`); router.back(); }} />
    </Screen>
  );
}
