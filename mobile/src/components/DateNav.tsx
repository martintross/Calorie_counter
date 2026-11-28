import { View } from 'react-native';

import { IconBack, IconFwd } from '@/components/icons';
import { IconBtn, T } from '@/components/ui';
import { addDays, dateLabel, dkey, longDate, today0 } from '@/lib/dates';
import { useUI } from '@/store/ui';
import { useColors } from '@/theme';

/** Previous / next day switcher shared by Today and Nutrition. */
export function DateNav() {
  const c = useColors();
  const date = useUI((s) => s.date);
  const setDate = useUI((s) => s.setDate);
  const isToday = dkey(date) === dkey(today0());
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn label="Previous day" onPress={() => setDate(addDays(date, -1))}><IconBack color={c.ink} /></IconBtn>
      <View style={{ alignItems: 'center' }}>
        <T v="h1" accessibilityRole="header">{dateLabel(date)}</T>
        <T v="small" muted>{longDate(date)}</T>
      </View>
      <IconBtn label="Next day" disabled={isToday} onPress={() => setDate(addDays(date, 1))}><IconFwd color={c.ink} /></IconBtn>
    </View>
  );
}
