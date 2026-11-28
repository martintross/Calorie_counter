// Cloud sync with Supabase.
//
// The phone stays the source of truth while you use it: every change is saved on the device first,
// so logging works offline. This module watches the data store for changes, remembers which records
// changed ("dirty"), and uploads them shortly after. It also downloads anything changed on your other
// devices. If the same record changed in both places, the version still waiting to upload wins.
//
// A record is a day (food, exercise, water), a weigh-in, a custom food, a saved meal, or your profile.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { addDays, dkey, today0 } from '@/lib/dates';
import { KEEP_DAYS } from '@/lib/nutrition';
import { supabase } from '@/lib/supabase';
import type { AppData, CustomFood, Day, Profile, SavedMeal } from '@/lib/types';
import { useData } from '@/store/data';

type Dirty = { profile: boolean; days: string[]; weights: string[]; foods: string[]; meals: string[] };
const noDirty = (): Dirty => ({ profile: false, days: [], weights: [], foods: [], meals: [] });

export type SyncStatus = 'signedOut' | 'choosing' | 'idle' | 'syncing' | 'offline' | 'error';
/** First sign-in on this phone: what to do with the data already here. */
export type Choice = 'remoteEmpty' | 'remoteHasData';

type SyncState = {
  // Saved on the device
  /** Account whose data is on this phone (null = never synced) */
  ownerId: string | null;
  lastPulled: string | null;
  lastSynced: string | null;
  dirty: Dirty;
  // Not saved
  hydrated: boolean;
  session: Session | null;
  status: SyncStatus;
  choice: Choice | null;
  error: string | null;
};

export const useSync = create<SyncState>()(
  persist(
    (): SyncState => ({
      ownerId: null, lastPulled: null, lastSynced: null, dirty: noDirty(),
      hydrated: false, session: null, status: 'signedOut', choice: null, error: null,
    }),
    {
      name: 'morsel-sync',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ ownerId, lastPulled, lastSynced, dirty }) => ({ ownerId, lastPulled, lastSynced, dirty }),
      onRehydrateStorage: () => () => useSync.setState({ hydrated: true }),
    },
  ),
);

export const pendingCount = (d: Dirty) => (d.profile ? 1 : 0) + d.days.length + d.weights.length + d.foods.length + d.meals.length;

const uniq = (a: string[]) => [...new Set(a)];
const cutoff = () => dkey(addDays(today0(), -(KEEP_DAYS - 1)));
const message = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

/* ---------- change tracking ---------- */

let applyingRemote = false;

function changedKeys<T>(next: Record<string, T>, prev: Record<string, T>) {
  const out: string[] = [];
  for (const k of new Set([...Object.keys(next), ...Object.keys(prev)])) if (next[k] !== prev[k]) out.push(k);
  return out;
}
const byId = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map((x) => [x.id, x]));
const byDate = (a: AppData['weights']) => Object.fromEntries(a.map((w) => [w.date, w.lb]));

function trackChanges(next: AppData, prev: AppData) {
  if (applyingRemote) return;
  const profile = next.profile !== prev.profile || next.favorites !== prev.favorites || next.recents !== prev.recents;
  const days = next.days === prev.days ? [] : changedKeys(next.days, prev.days);
  const weights = next.weights === prev.weights ? [] : changedKeys(byDate(next.weights), byDate(prev.weights));
  const foods = next.customFoods === prev.customFoods ? [] : changedKeys(byId(next.customFoods), byId(prev.customFoods));
  const meals = next.meals === prev.meals ? [] : changedKeys(byId(next.meals), byId(prev.meals));
  if (!profile && !days.length && !weights.length && !foods.length && !meals.length) return;
  const d = useSync.getState().dirty;
  useSync.setState({
    dirty: {
      profile: d.profile || profile, days: uniq([...d.days, ...days]), weights: uniq([...d.weights, ...weights]),
      foods: uniq([...d.foods, ...foods]), meals: uniq([...d.meals, ...meals]),
    },
  });
  // Any change (even to a record already waiting) schedules an upload.
  schedulePush();
}

function markAllDirty() {
  const s = useData.getState();
  useSync.setState({
    dirty: { profile: true, days: Object.keys(s.days), weights: s.weights.map((w) => w.date), foods: s.customFoods.map((f) => f.id), meals: s.meals.map((m) => m.id) },
  });
}

/* ---------- upload ---------- */

let pushTimer: ReturnType<typeof setTimeout> | undefined;
let busy: Promise<void> | null = null;

function schedulePush(delay = 1500) {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { void syncNow({ pullToo: false }); }, delay);
}

// Records stay on the "waiting to upload" list until the server confirms them. If the app closes or
// the network drops mid-upload, they simply upload next time (uploading twice is harmless).
async function push(uid: string) {
  const taken = useSync.getState().dirty;
  if (!pendingCount(taken)) return;
  const s = useData.getState();
  const wmap = byDate(s.weights);
  const fmap = byId(s.customFoods);
  const mmap = byId(s.meals);
  const ops: PromiseLike<{ error: unknown }>[] = [];
  if (taken.profile)
    ops.push(supabase.from('profiles').upsert({ user_id: uid, profile: s.profile, favorites: s.favorites, recents: s.recents }));
  const days = taken.days.filter((k) => k >= cutoff());
  if (days.length)
    ops.push(supabase.from('days').upsert(days.map((k) => ({ user_id: uid, day: k, data: s.days[k] ?? { entries: [], ex: [] }, deleted: !s.days[k] })), { onConflict: 'user_id,day' }));
  if (taken.weights.length)
    ops.push(supabase.from('weigh_ins').upsert(taken.weights.map((k) => ({ user_id: uid, day: k, lb: wmap[k] ?? 0, deleted: wmap[k] === undefined })), { onConflict: 'user_id,day' }));
  if (taken.foods.length)
    ops.push(supabase.from('custom_foods').upsert(taken.foods.map((id) => ({ user_id: uid, id, data: fmap[id] ?? {}, deleted: !fmap[id] })), { onConflict: 'user_id,id' }));
  if (taken.meals.length)
    ops.push(supabase.from('meals').upsert(taken.meals.map((id) => ({ user_id: uid, id, data: mmap[id] ?? {}, deleted: !mmap[id] })), { onConflict: 'user_id,id' }));
  // Keep the cloud to the same 3 months as the phone.
  ops.push(supabase.from('days').delete().lt('day', cutoff()));
  const results = await Promise.all(ops);
  const failed = results.find((r) => r.error);
  if (failed) throw failed.error;

  // Uploaded. Take records off the list only if they haven't changed again since this upload began.
  const now = useData.getState();
  const nw = byDate(now.weights), nf = byId(now.customFoods), nm = byId(now.meals);
  const d = useSync.getState().dirty;
  const done = (list: string[], key: string, same: boolean) => list.includes(key) && same;
  const next: Dirty = {
    profile: d.profile && !(taken.profile && now.profile === s.profile && now.favorites === s.favorites && now.recents === s.recents),
    days: d.days.filter((k) => !done(taken.days, k, now.days[k] === s.days[k])),
    weights: d.weights.filter((k) => !done(taken.weights, k, nw[k] === wmap[k])),
    foods: d.foods.filter((id) => !done(taken.foods, id, nf[id] === fmap[id])),
    meals: d.meals.filter((id) => !done(taken.meals, id, nm[id] === mmap[id])),
  };
  useSync.setState({ dirty: next });
  if (pendingCount(next)) schedulePush();
}

/* ---------- download ---------- */

type Row<T> = T & { updated_at: string; deleted?: boolean };

async function pull() {
  const { lastPulled } = useSync.getState();
  // Re-read a few seconds back so a change saved at the same moment as the last download isn't missed.
  const since = lastPulled ? new Date(Date.parse(lastPulled) - 5000).toISOString() : '1970-01-01T00:00:00Z';
  const [prof, days, weights, foods, meals] = await Promise.all([
    supabase.from('profiles').select('profile, favorites, recents, updated_at').gt('updated_at', since).maybeSingle(),
    supabase.from('days').select('day, data, deleted, updated_at').gt('updated_at', since).gte('day', cutoff()).limit(1000),
    supabase.from('weigh_ins').select('day, lb, deleted, updated_at').gt('updated_at', since).limit(5000),
    supabase.from('custom_foods').select('id, data, deleted, updated_at').gt('updated_at', since).limit(5000),
    supabase.from('meals').select('id, data, deleted, updated_at').gt('updated_at', since).limit(5000),
  ]);
  const err = [prof, days, weights, foods, meals].find((r) => r.error)?.error;
  if (err) throw err;

  const dirty = useSync.getState().dirty;
  let newest = lastPulled ?? '';
  const seen = (u: string) => { if (u > newest) newest = u; };

  applyingRemote = true;
  try {
    useData.setState((s) => {
      const next: Partial<AppData> = {};
      const p = prof.data as Row<{ profile: Profile; favorites: string[]; recents: string[] }> | null;
      if (p) {
        seen(p.updated_at);
        if (!dirty.profile) Object.assign(next, { profile: { ...s.profile, ...p.profile }, favorites: p.favorites, recents: p.recents });
      }
      const dayRows = (days.data ?? []) as Row<{ day: string; data: Day }>[];
      if (dayRows.length) {
        const out = { ...s.days };
        for (const r of dayRows) {
          seen(r.updated_at);
          if (dirty.days.includes(r.day)) continue;
          if (r.deleted) delete out[r.day];
          else out[r.day] = r.data;
        }
        next.days = out;
      }
      const wRows = (weights.data ?? []) as Row<{ day: string; lb: number }>[];
      if (wRows.length) {
        const map = byDate(s.weights);
        for (const r of wRows) {
          seen(r.updated_at);
          if (dirty.weights.includes(r.day)) continue;
          if (r.deleted) delete map[r.day];
          else map[r.day] = Number(r.lb);
        }
        next.weights = Object.entries(map).map(([date, lb]) => ({ date, lb })).sort((a, b) => (a.date < b.date ? -1 : 1));
      }
      const merge = <T extends { id: string }>(cur: T[], rows: Row<{ id: string; data: T }>[], skip: string[]) => {
        const map = byId(cur);
        for (const r of rows) {
          seen(r.updated_at);
          if (skip.includes(r.id)) continue;
          if (r.deleted) delete map[r.id];
          else map[r.id] = { ...r.data, id: r.id };
        }
        return Object.values(map);
      };
      const fRows = (foods.data ?? []) as Row<{ id: string; data: CustomFood }>[];
      if (fRows.length) next.customFoods = merge(s.customFoods, fRows, dirty.foods);
      const mRows = (meals.data ?? []) as Row<{ id: string; data: SavedMeal }>[];
      if (mRows.length) next.meals = merge(s.meals, mRows, dirty.meals);
      return next;
    });
  } finally {
    applyingRemote = false;
  }
  useSync.setState({ lastPulled: newest || lastPulled });
}

/* ---------- public API ---------- */

/** Upload pending changes, then (by default) download changes from other devices. */
export function syncNow({ pullToo = true } = {}): Promise<void> {
  const { session, ownerId, choice } = useSync.getState();
  const uid = session?.user.id;
  if (!uid || ownerId !== uid || choice) return Promise.resolve();
  if (busy) return busy.then(() => syncNow({ pullToo }));
  useSync.setState({ status: 'syncing', error: null });
  busy = (async () => {
    try {
      await push(uid);
      if (pullToo) await pull();
      useSync.setState({ status: 'idle', lastSynced: new Date().toISOString(), error: null });
    } catch (e) {
      const msg = message(e);
      const offline = /network|fetch|timed? ?out|offline/i.test(msg);
      useSync.setState({ status: offline ? 'offline' : 'error', error: offline ? null : msg });
    } finally {
      busy = null;
    }
  })();
  return busy;
}

/** Called on sign-in: either carry on syncing, or ask what to do with the data on this phone. */
async function connect(session: Session) {
  const uid = session.user.id;
  if (useSync.getState().ownerId === uid) {
    useSync.setState({ status: 'idle', choice: null });
    await syncNow();
    return;
  }
  const { data, error } = await supabase.from('profiles').select('user_id').maybeSingle();
  if (error) {
    useSync.setState({ status: 'error', error: message(error) });
    return;
  }
  useSync.setState({ status: 'choosing', choice: data ? 'remoteHasData' : 'remoteEmpty' });
}

/**
 * Answer the first-sign-in question.
 * - upload: send this phone's data to the account (for an account that already has data, the
 *   phone's version of a day wins where both have one)
 * - fresh: keep your goals, clear the logs, and start syncing from empty
 * - download: replace this phone's data with the account's
 */
export async function resolveChoice(choice: 'upload' | 'fresh' | 'download') {
  const uid = useSync.getState().session?.user.id;
  if (!uid) return;
  applyingRemote = true;
  try {
    if (choice === 'fresh' || choice === 'download') useData.getState().clearLogs();
  } finally {
    applyingRemote = false;
  }
  useSync.setState({ ownerId: uid, choice: null, lastPulled: null, dirty: noDirty() });
  if (choice === 'upload') markAllDirty();
  if (choice === 'fresh') useSync.setState({ dirty: { ...noDirty(), profile: true } });
  await syncNow();
}

export async function signOut() {
  await syncNow({ pullToo: false });
  await supabase.auth.signOut();
}

/** Deletes the account and everything stored in the cloud. Data on this phone is kept. */
export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await supabase.auth.signOut({ scope: 'local' });
  useSync.setState({ ownerId: null, lastPulled: null, lastSynced: null, dirty: noDirty() });
}

/** Start sync once saved data has loaded. Safe to call more than once. */
let started = false;
export function startSync() {
  if (started) return;
  started = true;
  useData.subscribe((next, prev) => trackChanges(next, prev));
  supabase.auth.onAuthStateChange((event, session) => {
    useSync.setState({ session });
    if (!session) {
      useSync.setState({ status: 'signedOut', choice: null });
      return;
    }
    // Run outside the auth callback, as Supabase recommends (calling it inside can deadlock).
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => { void connect(session); }, 0);
  });
  AppState.addEventListener('change', (s) => {
    if (s === 'active') void syncNow();
    else void syncNow({ pullToo: false });
  });
}
