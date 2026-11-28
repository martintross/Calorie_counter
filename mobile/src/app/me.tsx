// Me: daily budget, macro targets (preset, % of calories or grams), water goal, your plan, and settings.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Btn, Card, Chips, CommitField, Note, NumberField, Row, Screen, T } from '@/components/ui';
import { budget, fmt, latestWeight, SPLITS, targets } from '@/lib/nutrition';
import type { MacroMode, Profile } from '@/lib/types';
import { useData } from '@/store/data';
import { pendingCount, useSync } from '@/store/sync';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';

type Mode = MacroMode['mode'];

export default function Me() {
  const c = useColors();
  const data = useData();
  const showToast = useUI((s) => s.showToast);
  const [confirmReset, setConfirmReset] = useState(false);
  const session = useSync((s) => s.session);
  const syncStatus = useSync((s) => s.status);
  const pending = useSync((s) => pendingCount(s.dirty));
  const p = data.profile;
  const b = budget(p, latestWeight(data));
  const tg = targets(p, b);
  const m = p.macro;
  const up = (patch: Partial<Profile>) => data.updateProfile(patch);
  const macroCal = tg.p * 4 + tg.c * 4 + tg.f * 9;

  // Each custom mode starts from the targets currently in effect, so switching never jumps.
  const setMode = (mode: Mode) => {
    if (mode === m.mode) return;
    if (mode === 'custom') data.setMacro({ mode, p: tg.p, c: tg.c, f: tg.f, fib: tg.fib });
    else if (mode === 'pct') {
      const pp = Math.round(((tg.p * 4) / b) * 100), cc = Math.round(((tg.c * 4) / b) * 100);
      data.setMacro({ mode, pp, cc, ff: Math.max(0, 100 - pp - cc), fib: tg.fib });
    } else data.setMacro({ mode });
  };
  const half = (node: ReactNode, key: string) => <View key={key} style={{ width: '48%' }}>{node}</View>;

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => router.push('/account')}>
        <Card>
          <Row gap={12}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: font.displayHeavy, color: c.accentInk }}>{(p.name.trim()[0] ?? '?').toUpperCase()}</T>
            </View>
            <View style={{ flex: 1 }}>
              <T v="bold">{p.name}</T>
              <T v="small" muted>{session ? `${session.user.email} · ${syncStatus === 'idle' && !pending ? 'backed up' : syncStatus === 'offline' ? 'offline' : syncStatus === 'error' ? 'sync problem' : pending ? `${pending} to upload` : 'syncing'}` : 'Saved on this phone only. Tap to sign in and back up.'}</T>
            </View>
            <T muted>›</T>
          </Row>
        </Card>
      </Pressable>

      <Row style={{ justifyContent: 'space-between', backgroundColor: c.brand, borderRadius: 16, padding: 16 }}>
        <T color={c.brandInk}>Daily budget</T>
        <T color={c.brandInk} style={{ fontFamily: font.displayHeavy, fontSize: 30 }}>{fmt(b)} cal</T>
      </Row>
      <T v="small" muted>Mifflin-St Jeor resting rate × activity, minus {p.rate * 500} cal/day for {p.rate} lb/week.</T>

      <Card style={{ gap: 12 }}>
        <T v="h2">Daily targets</T>
        <T v="small" muted style={{ fontFamily: font.semibold }}>Protein, carbs and fat</T>
        <Chips<Mode>
          options={[...(Object.keys(SPLITS) as (keyof typeof SPLITS)[]).map((k) => [k, SPLITS[k][0]] as [Mode, string]), ['pct', 'Custom: % of calories'], ['custom', 'Custom: grams']]}
          value={m.mode} onChange={setMode} />
        {m.mode === 'pct' ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
              {half(<NumberField label="Protein (% of cal)" value={m.pp} onCommit={(v) => data.setMacro({ ...m, pp: Math.round(v) })} />, 'pp')}
              {half(<NumberField label="Carbs (% of cal)" value={m.cc} onCommit={(v) => data.setMacro({ ...m, cc: Math.round(v) })} />, 'cc')}
              {half(<NumberField label="Fat (% of cal)" value={m.ff} onCommit={(v) => data.setMacro({ ...m, ff: Math.round(v) })} />, 'ff')}
              {half(<NumberField label="Fiber (g)" value={m.fib} onCommit={(v) => data.setMacro({ ...m, fib: Math.round(v) })} />, 'fib')}
            </View>
            <T v="small" color={m.pp + m.cc + m.ff === 100 ? c.ok : c.danger}>
              These add up to {m.pp + m.cc + m.ff}%{m.pp + m.cc + m.ff === 100 ? '.' : '. Adjust them to total 100%.'} Grams update automatically when your budget changes.
            </T>
          </>
        ) : null}
        {m.mode === 'custom' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
            {half(<NumberField label="Protein (g)" value={m.p} onCommit={(v) => data.setMacro({ ...m, p: Math.round(v) })} />, 'p')}
            {half(<NumberField label="Carbs (g)" value={m.c} onCommit={(v) => data.setMacro({ ...m, c: Math.round(v) })} />, 'c')}
            {half(<NumberField label="Fat (g)" value={m.f} onCommit={(v) => data.setMacro({ ...m, f: Math.round(v) })} />, 'f')}
            {half(<NumberField label="Fiber (g)" value={m.fib} onCommit={(v) => data.setMacro({ ...m, fib: Math.round(v) })} />, 'fib')}
          </View>
        ) : null}
        <NumberField label="Water goal (8 fl oz cups)" value={p.water} onCommit={(v) => v >= 1 && up({ water: Math.round(v) })} />
        <T v="small" muted>
          Targets: <T v="small" style={{ fontFamily: font.bold }}>{tg.p}g protein · {tg.c}g carbs · {tg.f}g fat · {tg.fib}g fiber</T>. Those add up to {fmt(macroCal)} cal
          {m.mode === 'custom' && Math.abs(macroCal - b) > 100 ? `, which is ${fmt(Math.abs(macroCal - b))} cal ${macroCal > b ? 'over' : 'under'} your budget` : ''}.
        </T>
      </Card>

      <Card style={{ gap: 12 }}>
        <T v="h2">Your plan</T>
        <CommitField label="Name" value={p.name} onCommit={(t) => up({ name: t.trim() || 'You' })} />
        <T v="small" muted style={{ fontFamily: font.semibold }}>Sex (for the formula)</T>
        <Chips options={[['female', 'Female'], ['male', 'Male']]} value={p.sex} onChange={(sex) => up({ sex })} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {half(<NumberField label="Age" value={p.age} onCommit={(v) => v >= 13 && v <= 100 && up({ age: Math.round(v) })} />, 'age')}
          {half(<NumberField label="Height (ft)" value={Math.floor(p.heightIn / 12)} onCommit={(v) => up({ heightIn: Math.round(v) * 12 + (p.heightIn % 12) })} />, 'ft')}
          {half(<NumberField label="Height (in)" value={p.heightIn % 12} onCommit={(v) => up({ heightIn: Math.floor(p.heightIn / 12) * 12 + Math.min(11, Math.round(v)) })} />, 'in')}
          {half(<NumberField decimal label="Start weight (lb)" value={p.start} onCommit={(v) => v > 50 && up({ start: v })} />, 'start')}
          {half(<NumberField decimal label="Goal weight (lb)" value={p.goal} onCommit={(v) => v > 50 && up({ goal: v })} />, 'goal')}
        </View>
        <T v="small" muted style={{ fontFamily: font.semibold }}>Activity level</T>
        <Chips options={[[1.2, 'Mostly sitting'], [1.375, 'Lightly active (1–3 workouts/week)'], [1.55, 'Active (3–5/week)'], [1.725, 'Very active (6–7/week)']]} value={p.activity} onChange={(activity) => up({ activity })} />
        <T v="small" muted style={{ fontFamily: font.semibold }}>Weekly goal</T>
        <Chips options={[[0, 'Maintain'], [0.5, 'Lose ½ lb'], [1, 'Lose 1 lb'], [1.5, 'Lose 1½ lb'], [2, 'Lose 2 lb']]} value={p.rate} onChange={(rate) => up({ rate })} />
      </Card>

      <Card style={{ gap: 10 }}>
        <T v="h2">Connections</T>
        <T v="small" style={{ fontFamily: font.semibold }}>AI food recognition (photo and Describe)</T>
        <Chips options={[['on', 'On'], ['off', 'Off']]} value={p.aiConsent ? 'on' : 'off'} onChange={(v) => up({ aiConsent: v === 'on' })} />
        <T v="small" muted>When on, photos and descriptions you choose to analyze are sent to Anthropic’s Claude AI through Morsel’s server. Needs you to be signed in. Coming next: Apple Health.</T>
        {session ? null : confirmReset ? (
          <Note>
            <T v="semibold">Replace everything with fresh sample data?</T>
            <Row style={{ marginTop: 10 }}>
              <Btn style={{ flex: 1 }} kind="ghost" title="Cancel" onPress={() => setConfirmReset(false)} />
              <Btn style={{ flex: 1 }} kind="dangerSolid" title="Reset" onPress={() => { data.resetSample(); setConfirmReset(false); showToast('Sample data restored'); }} />
            </Row>
          </Note>
        ) : <Btn kind="danger" title="Reset sample data" onPress={() => setConfirmReset(true)} />}
      </Card>
    </Screen>
  );
}
