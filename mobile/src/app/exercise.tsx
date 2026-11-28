import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Btn, Card, Dot, Field, ListRow, Row, Screen, T } from '@/components/ui';
import { dkey } from '@/lib/dates';
import { EXERCISE } from '@/lib/nutrition';
import { useData } from '@/store/data';
import { useUI } from '@/store/ui';

export default function AddExercise() {
  const date = dkey(useUI((s) => s.date));
  const addExercise = useData((s) => s.addExercise);
  const showToast = useUI((s) => s.showToast);
  const [name, setName] = useState('');
  const [cal, setCal] = useState('');
  const add = (n: string, c: number) => { addExercise(date, n, c); showToast(`Added ${n}`); router.back(); };
  return (
    <Screen>
      <Card pad={false}>
        {EXERCISE.map(([n, c], i) => <ListRow key={n} first={i === 0} title={n} right={`+${c}`} left={<Dot name={n} accent />} onPress={() => add(n, c)} />)}
      </Card>
      <T v="label">Or enter your own</T>
      <Row>
        <View style={{ flex: 2 }}><Field placeholder="Activity" value={name} onChangeText={setName} /></View>
        <View style={{ flex: 1 }}><Field placeholder="cal" keyboardType="number-pad" value={cal} onChangeText={setCal} /></View>
      </Row>
      <Btn title="Add" disabled={!(parseFloat(cal) > 0)} onPress={() => add(name.trim() || 'Exercise', parseFloat(cal))} />
    </Screen>
  );
}
