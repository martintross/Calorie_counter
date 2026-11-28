// Search, scan, photo and describe: the four ways to find food. Used by the + screen (to log food)
// and by the meal builder (to add ingredients).
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, TextInput, View } from 'react-native';

import { IconCamera, IconMic, IconScan, IconSearch } from '@/components/icons';
import { Btn, Card, Dot, Field, ListRow, Note, Row, Seg, Stepper, T } from '@/components/ui';
import { fmt, qtyLabel } from '@/lib/nutrition';
import { parseMeal } from '@/lib/parse';
import type { Food } from '@/lib/types';
import { analyzeMealPhoto, analyzeMealText } from '@/services/ai';
import { lookupBarcode } from '@/services/foodLookup';
import { useCatalog, useData } from '@/store/data';
import { useSync } from '@/store/sync';
import { font, useColors } from '@/theme';

type Tab = 'search' | 'scan' | 'photo' | 'describe';
/** A food picked from a photo or description, with how many of its servings to add. */
export type PickedItem = { food: Food; qty: number };

export function FoodPicker({ mode, onPick, onPickMany, onQuickAdd, onCustom }: {
  mode: 'log' | 'ingredient';
  onPick: (food: Food) => void;
  onPickMany: (items: PickedItem[]) => void;
  onQuickAdd?: (cal: number) => void;
  onCustom: () => void;
}) {
  const [tab, setTab] = useState<Tab>('search');
  const tabs = [
    { v: 'search' as const, label: 'Search', icon: (col: string) => <IconSearch color={col} /> },
    { v: 'scan' as const, label: 'Scan', icon: (col: string) => <IconScan color={col} /> },
    { v: 'photo' as const, label: 'Photo', icon: (col: string) => <IconCamera color={col} /> },
    ...(mode === 'log' ? [{ v: 'describe' as const, label: 'Describe', icon: (col: string) => <IconMic color={col} /> }] : []),
  ];
  const verb = mode === 'log' ? 'Add' : 'Add to meal';
  return (
    <View style={{ gap: 12 }}>
      <Seg options={tabs} value={tab} onChange={setTab} />
      {tab === 'search' && <SearchPanel mode={mode} onPick={onPick} onQuickAdd={onQuickAdd} />}
      {tab === 'scan' && <ScanPanel onPick={onPick} />}
      {tab === 'photo' && <PhotoPanel verb={verb} onPickMany={onPickMany} />}
      {tab === 'describe' && <DescribePanel onPickMany={onPickMany} />}
      <Note>Can’t find the exact product? Create it with the numbers from its nutrition label.</Note>
      <Btn kind="ghost" title="Create a custom food" onPress={onCustom} />
    </View>
  );
}

function FoodList({ foods, onPick, title }: { foods: Food[]; onPick: (f: Food) => void; title?: string }) {
  const favorites = useData((s) => s.favorites);
  if (!foods.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {title ? <T v="label">{title}</T> : null}
      <Card pad={false}>
        {foods.map((f, i) => (
          <ListRow key={f.id} first={i === 0} title={f.name} star={favorites.includes(f.id)}
            sub={f.isMeal ? (f.servings && f.servings > 1 ? `Recipe · per serving, makes ${f.servings}` : `My meal · ${f.items?.length ?? 0} items`) : f.serving}
            right={fmt(f.cal)} left={<Dot name={f.name} accent={f.isMeal} />} onPress={() => onPick(f)} />
        ))}
      </Card>
    </View>
  );
}

function SearchPanel({ mode, onPick, onQuickAdd }: { mode: 'log' | 'ingredient'; onPick: (f: Food) => void; onQuickAdd?: (cal: number) => void }) {
  const { list, byId } = useCatalog();
  const favorites = useData((s) => s.favorites);
  const recents = useData((s) => s.recents);
  const [q, setQ] = useState('');
  const [qa, setQa] = useState('');
  const query = q.trim().toLowerCase();
  const usable = (f?: Food): f is Food => !!f && (mode === 'log' || !f.isMeal);
  const hits = useMemo(
    () => (query ? list.filter((f) => usable(f) && (f.name.toLowerCase().includes(query) || f.k.some((k) => k.includes(query)))) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, list, mode],
  );
  const favs = favorites.map((id) => byId[id]).filter(usable);
  const mine = mode === 'log' ? list.filter((f) => f.isMeal) : [];
  const rec = recents.map((id) => byId[id]).filter((f): f is Food => usable(f) && !f.isMeal && !favorites.includes(f.id)).slice(0, 8);
  return (
    <View style={{ gap: 12 }}>
      <Field placeholder="Search foods" value={q} onChangeText={setQ} autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" />
      {query ? (
        <>
          <FoodList foods={hits} onPick={onPick} />
          {!hits.length && <T muted>No match in the food list for “{q.trim()}”. The full app will also search the USDA and Open Food Facts databases.</T>}
        </>
      ) : (
        <>
          {favs.length ? <FoodList title="Favorites" foods={favs} onPick={onPick} /> : <T v="small" muted>Tap ☆ on any food to keep it at the top of this list.</T>}
          <FoodList title="My meals" foods={mine} onPick={onPick} />
          <FoodList title={mode === 'log' ? 'Recent' : 'Recent foods'} foods={mode === 'log' ? rec : list.filter((f) => !f.isMeal).slice(0, 60)} onPick={onPick} />
        </>
      )}
      {mode === 'log' && onQuickAdd ? (
        <Note>
          <T v="small" muted><T v="small" style={{ fontFamily: font.bold }}>Quick add:</T> log calories without a food.</T>
          <Row style={{ marginTop: 8 }}>
            <View style={{ flex: 1 }}><Field placeholder="Calories" keyboardType="number-pad" value={qa} onChangeText={setQa} /></View>
            <Btn title="Add" onPress={() => { const n = parseFloat(qa); if (n > 0) onQuickAdd(n); }} disabled={!(parseFloat(qa) > 0)} />
          </Row>
        </Note>
      ) : null}
    </View>
  );
}

function ScanPanel({ onPick }: { onPick: (f: Food) => void }) {
  const c = useColors();
  const { list } = useCatalog();
  const addCustomFood = useData((s) => s.addCustomFood);
  const [perm, requestPerm] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<{ kind: 'busy' | 'miss' | 'error'; text: string } | null>(null);
  const busy = useRef(false);
  const samples = list.filter((f) => f.pkg);

  async function find(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits || busy.current) return;
    busy.current = true;
    try {
      // Codes are compared without leading zeros: UPC-A and EAN-13 versions of the same product differ only by one.
      const norm = (s: string) => s.replace(/^0+/, '');
      const local = list.find((f) => f.barcode && norm(f.barcode) === norm(digits));
      if (local) return onPick(local);
      setStatus({ kind: 'busy', text: `Looking up ${digits}…` });
      const found = await lookupBarcode(digits);
      if (!found) return setStatus({ kind: 'miss', text: `No product found for ${digits}. Try again, or create it as a custom food.` });
      // Save the product so it shows up in search and history like any other food.
      const id = addCustomFood({ ...found, id: `off_${digits}` });
      setStatus(null);
      onPick({ ...found, id, k: [found.name.toLowerCase()], user: true });
    } catch {
      setStatus({ kind: 'error', text: "Couldn’t reach the product database. Check your connection and try again." });
    } finally {
      setTimeout(() => { busy.current = false; }, 1500);
    }
  }

  const onScan = (r: BarcodeScanningResult) => { if (!busy.current) find(r.data); };

  return (
    <View style={{ gap: 12 }}>
      {Platform.OS === 'web' ? (
        <Note>Camera scanning works in the iPhone app. Here you can type a barcode or tap a sample.</Note>
      ) : !perm ? null : perm.granted ? (
        <View style={{ height: 240, borderRadius: 18, overflow: 'hidden', backgroundColor: '#0d1512' }}>
          <CameraView style={{ flex: 1 }} facing="back" onBarcodeScanned={onScan}
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: '15%', right: '15%', top: '28%', bottom: '28%', borderWidth: 3, borderColor: '#fff', borderRadius: 12 }} />
          <T v="small" color="#d8e4df" style={{ position: 'absolute', bottom: 10, alignSelf: 'center' }}>Point at a barcode</T>
        </View>
      ) : (
        <Card style={{ gap: 10, alignItems: 'flex-start' }}>
          <T v="h3">Scan barcodes with your camera</T>
          <T muted>Morsel only uses the camera while this screen is open.</T>
          {perm.canAskAgain ? <Btn title="Allow camera" onPress={requestPerm} />
            : <T v="small" muted>Camera access is off. Turn it on in Settings › Expo Go (or Morsel) › Camera.</T>}
        </Card>
      )}
      {status ? (
        <Row>
          {status.kind === 'busy' ? <ActivityIndicator color={c.brand} /> : null}
          <T style={{ flex: 1, color: status.kind === 'busy' ? c.muted : c.danger }}>{status.text}</T>
        </Row>
      ) : null}
      <Row>
        <View style={{ flex: 1 }}><Field placeholder="Barcode number" keyboardType="number-pad" value={code} onChangeText={setCode} onSubmitEditing={() => find(code)} /></View>
        <Btn title="Look up" onPress={() => find(code)} disabled={!code.trim()} />
      </Row>
      <T v="label">Sample packages</T>
      <Card pad={false}>
        {samples.map((f, i) => (
          <ListRow key={f.id} first={i === 0} title={f.name} sub={f.barcode} left={<Dot name={f.name} />} onPress={() => find(f.barcode!)} />
        ))}
      </Card>
    </View>
  );
}

function ItemsList({ items, setItems, verb, onDone }: { items: PickedItem[]; setItems: (i: PickedItem[]) => void; verb: string; onDone: (i: PickedItem[]) => void }) {
  const c = useColors();
  if (!items.length) return <T muted>No foods found.</T>;
  const tot = items.reduce((a, it) => a + it.food.cal * it.qty, 0);
  const setQty = (n: number, q: number) => setItems(items.map((it, i) => (i === n ? { ...it, qty: Math.max(0.25, Math.round(q * 4) / 4) } : it)));
  return (
    <View style={{ gap: 10 }}>
      <T v="small" muted>Check the list: change amounts with − and +, or remove anything that’s wrong.</T>
      <Card pad={false}>
        {items.map((it, n) => (
          <View key={`${it.food.id}-${n}`} style={{ paddingVertical: 10, paddingHorizontal: 16, gap: 6, borderTopWidth: n ? 1 : 0, borderTopColor: c.line }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T v="semibold" numberOfLines={1}>{it.food.name}</T>
                <T v="small" muted numberOfLines={1}>{qtyLabel(it.qty)} × {it.food.serving}</T>
              </View>
              <T v="semibold">{fmt(it.food.cal * it.qty)}</T>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Stepper small label={it.food.name} value={qtyLabel(it.qty)} onMinus={() => setQty(n, it.qty - 0.25)} onPlus={() => setQty(n, it.qty + 0.25)} />
              <Btn kind="danger" small title="Remove" onPress={() => setItems(items.filter((_, i) => i !== n))} />
            </Row>
          </View>
        ))}
      </Card>
      <Btn title={`${verb} · ${items.length} item${items.length > 1 ? 's' : ''} · ${fmt(tot)} cal`} onPress={() => onDone(items)} />
    </View>
  );
}

/** Whether AI can be used right now, and the screen to show when it can't. */
function useAiGate() {
  const session = useSync((s) => s.session);
  const consent = useData((s) => s.profile.aiConsent);
  const updateProfile = useData((s) => s.updateProfile);
  return { ready: !!session && !!consent, signedIn: !!session, consent: !!consent, allow: () => updateProfile({ aiConsent: true }) };
}

function AiConsent({ onAllow, onSkip, skipLabel }: { onAllow: () => void; onSkip?: () => void; skipLabel?: string }) {
  return (
    <Card style={{ gap: 10 }}>
      <T v="h3">Use AI to identify food?</T>
      <T v="small" muted>To recognize food in a photo or a description, Morsel sends it to Anthropic’s Claude AI through Morsel’s server. Claude estimates each food and its portion. Morsel doesn’t keep your photos, and you can turn this off any time in Me.</T>
      <Btn title="Allow AI" onPress={onAllow} />
      {onSkip ? <Btn kind="ghost" title={skipLabel ?? 'Not now'} onPress={onSkip} /> : null}
    </Card>
  );
}

function SignInForAi({ what }: { what: string }) {
  return (
    <Card style={{ gap: 10 }}>
      <T v="h3">Sign in to use {what}</T>
      <T v="small" muted>AI recognition runs through your Morsel account, so it needs you to be signed in.</T>
      <Btn title="Sign in" onPress={() => router.push('/account')} />
    </Card>
  );
}

function PhotoPanel({ verb, onPickMany }: { verb: string; onPickMany: (items: PickedItem[]) => void }) {
  const c = useColors();
  const gate = useAiGate();
  const [uri, setUri] = useState<string | null>(null);
  const [items, setItems] = useState<PickedItem[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function choose(source: 'camera' | 'library') {
    setErr('');
    try {
      if (source === 'camera') {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return setErr('Camera access is off. Turn it on in Settings, or choose a photo instead.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      const asset = res.canceled ? undefined : res.assets[0];
      if (!asset) return;
      setUri(asset.uri);
      setItems(null);
      setNote('');
      setBusy(true);
      const out = await analyzeMealPhoto(asset.uri, asset.width && asset.height ? { width: asset.width, height: asset.height } : undefined);
      setItems(out.foods.map((food) => ({ food, qty: 1 })));
      setNote(out.note);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t analyze that photo. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!gate.signedIn) return <SignInForAi what="photo logging" />;
  if (!gate.consent) return <AiConsent onAllow={gate.allow} />;
  return (
    <View style={{ gap: 12 }}>
      {!uri ? (
        <Card style={{ gap: 10 }}>
          <T v="h3">Snap your meal</T>
          <T muted>Take or choose a photo. You check the list of foods before anything is saved.</T>
          <Row><Btn style={{ flex: 1 }} title="Take photo" onPress={() => choose('camera')} /><Btn style={{ flex: 1 }} kind="ghost" title="Choose photo" onPress={() => choose('library')} /></Row>
        </Card>
      ) : (
        <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: c.surface2 }}>
          <Image source={{ uri }} style={{ width: '100%', height: 220 }} resizeMode="cover" accessibilityLabel="Your meal" />
          {busy ? (
            <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,20,16,.55)' }}>
              <ActivityIndicator color="#fff" /><T v="semibold" color="#fff" style={{ marginTop: 6 }}>Identifying foods…</T>
            </View>
          ) : items?.length ? (
            <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {items.map((i, n) => <T key={n} v="bold" color="#12261F" style={{ backgroundColor: 'rgba(255,255,255,.92)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, fontSize: 13, overflow: 'hidden' }}>{i.food.name.split(',')[0]}</T>)}
            </View>
          ) : null}
        </View>
      )}
      {err ? <T color={c.danger}>{err}</T> : null}
      {note ? <Note>{note}</Note> : null}
      {items ? <ItemsList items={items} setItems={setItems} verb={verb} onDone={onPickMany} /> : null}
      {uri && !busy ? <Btn kind="ghost" title="Use a different photo" onPress={() => { setUri(null); setItems(null); setNote(''); setErr(''); }} /> : null}
      {items ? <T v="small" muted>Amounts and nutrition are AI estimates from the photo.</T> : null}
    </View>
  );
}

function DescribePanel({ onPickMany }: { onPickMany: (items: PickedItem[]) => void }) {
  const c = useColors();
  const { list, byId } = useCatalog();
  const gate = useAiGate();
  const [skipAi, setSkipAi] = useState(false);
  const [text, setText] = useState('');
  const [items, setItems] = useState<PickedItem[] | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const useAi = gate.ready && !skipAi;

  async function find() {
    setErr(''); setNote(''); setItems(null);
    if (!useAi) {
      // Offline matcher against the food list (used when AI is off or you're signed out).
      const parsed = parseMeal(text, list);
      setItems(parsed.items.filter((i) => byId[i.fid]).map((i) => ({ food: byId[i.fid], qty: i.qty })));
      if (parsed.miss.length) setNote(`Didn’t recognize: ${parsed.miss.map((m) => `“${m}”`).join(', ')}.${gate.signedIn ? '' : ' Sign in to use AI, which understands far more.'}`);
      return;
    }
    setBusy(true);
    try {
      const out = await analyzeMealText(text);
      setItems(out.foods.map((food) => ({ food, qty: 1 })));
      setNote(out.note);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Couldn’t analyze that. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (gate.signedIn && !gate.consent && !skipAi)
    return <AiConsent onAllow={gate.allow} onSkip={() => setSkipAi(true)} skipLabel="Use the basic matcher instead" />;
  return (
    <View style={{ gap: 12 }}>
      <Note>Type it the way you’d say it, or tap the microphone on your keyboard to speak. For example: “two eggs, a slice of toast and a cup of coffee”.</Note>
      <TextInput multiline value={text} onChangeText={setText} placeholder="I had one apple with two tablespoons of peanut butter" placeholderTextColor={c.muted} accessibilityLabel="What you ate"
        style={{ minHeight: 90, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, borderRadius: 12, padding: 12, fontSize: 16, color: c.ink, fontFamily: font.body, textAlignVertical: 'top' }} />
      {busy ? <Row><ActivityIndicator color={c.brand} /><T muted>Working out what you had…</T></Row>
        : <Btn title="Find foods" onPress={find} disabled={!text.trim()} />}
      {err ? <T color={c.danger}>{err}</T> : null}
      {note ? <Note>{note}</Note> : null}
      {items ? <ItemsList items={items} setItems={setItems} verb="Add" onDone={onPickMany} /> : null}
      {items && useAi ? <T v="small" muted>Amounts and nutrition are AI estimates.</T> : null}
      {!useAi ? <T v="small" muted>{gate.signedIn ? 'Using the basic matcher. Turn on AI in Me for better results.' : 'Using the basic matcher. Sign in to use AI, which understands far more.'}</T> : null}
    </View>
  );
}
