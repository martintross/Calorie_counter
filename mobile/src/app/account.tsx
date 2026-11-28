// Account: sign in or create an account, choose what happens to this phone's data the first time,
// see sync status, sign out, or delete the account.
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Btn, Card, Field, Note, Row, Screen, T } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { deleteAccount, pendingCount, resolveChoice, signOut, syncNow, useSync } from '@/store/sync';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';

export default function Account() {
  const { session, status, choice } = useSync();
  if (!session) return <SignIn />;
  if (status === 'choosing' && choice) return <FirstSync choice={choice} />;
  return <SignedIn />;
}

function SignIn() {
  const c = useColors();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const valid = /\S+@\S+\.\S+/.test(email.trim()) && password.length >= 6;

  async function go(kind: 'in' | 'up') {
    setBusy(true);
    setMsg(null);
    const creds = { email: email.trim(), password };
    const { data, error } = kind === 'in' ? await supabase.auth.signInWithPassword(creds) : await supabase.auth.signUp(creds);
    setBusy(false);
    if (error) {
      const text = /invalid login/i.test(error.message) ? 'That email and password don’t match an account. Check them, or create an account.'
        : /not confirmed/i.test(error.message) ? 'Confirm your email first: open the link Supabase emailed you, then sign in here.'
        : /already registered/i.test(error.message) ? 'An account with this email already exists. Sign in instead.'
        : error.message;
      return setMsg({ ok: false, text });
    }
    if (kind === 'up' && !data.session) setMsg({ ok: true, text: 'Account created. Check your email for a confirmation link, then come back and sign in.' });
  }

  return (
    <Screen>
      <T v="h2">Back up and sync</T>
      <T muted>Sign in to keep your food log in the cloud and use Morsel on more than one device. Without an account, everything stays on this phone.</T>
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <Field label="Password (at least 6 characters)" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" />
      {msg ? <T color={msg.ok ? c.ok : c.danger}>{msg.text}</T> : null}
      {busy ? <ActivityIndicator color={c.brand} /> : (
        <Row>
          <Btn style={{ flex: 1 }} title="Sign in" disabled={!valid} onPress={() => go('in')} />
          <Btn style={{ flex: 1 }} kind="ghost" title="Create account" disabled={!valid} onPress={() => go('up')} />
        </Row>
      )}
    </Screen>
  );
}

function FirstSync({ choice }: { choice: 'remoteEmpty' | 'remoteHasData' }) {
  const [busy, setBusy] = useState(false);
  const pick = async (c: 'upload' | 'fresh' | 'download') => { setBusy(true); await resolveChoice(c); setBusy(false); };
  const option = (title: string, body: string, onPress: () => void, primary?: boolean) => (
    <Card style={{ gap: 8 }}>
      <T v="h3">{title}</T>
      <T v="small" muted>{body}</T>
      <Btn kind={primary ? 'primary' : 'ghost'} title={title} onPress={onPress} disabled={busy} />
    </Card>
  );
  return (
    <Screen>
      <T v="h2">{choice === 'remoteEmpty' ? 'Set up your account' : 'This account already has data'}</T>
      {choice === 'remoteEmpty' ? (
        <>
          <T muted>What should your new account start with?</T>
          {option('Start fresh', 'Keeps your name and goals, and starts with an empty food log. Choose this if you’ve only been trying out the sample data.', () => pick('fresh'), true)}
          {option('Upload this phone’s data', 'Copies everything on this phone, including any sample data still here, into your account.', () => pick('upload'))}
        </>
      ) : (
        <>
          <T muted>Your account has a food log saved from another phone or an earlier sign-in.</T>
          {option('Use my account’s data', 'Replaces what’s on this phone with your account’s data.', () => pick('download'), true)}
          {option('Merge this phone’s data in', 'Adds this phone’s data to your account. Where both have the same day, this phone’s version wins.', () => pick('upload'))}
        </>
      )}
      {busy ? <ActivityIndicator /> : null}
    </Screen>
  );
}

function SignedIn() {
  const c = useColors();
  const { session, status, lastSynced, dirty, error } = useSync();
  const showToast = useUI((s) => s.showToast);
  const [confirm, setConfirm] = useState<'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [delErr, setDelErr] = useState('');
  const pending = pendingCount(dirty);
  const statusText = {
    syncing: 'Syncing…',
    offline: 'Offline. Changes are saved on this phone and will upload when you’re back online.',
    error: `Sync problem: ${error ?? 'unknown error'}`,
    idle: pending ? `${pending} change${pending === 1 ? '' : 's'} waiting to upload` : 'Everything is backed up.',
    choosing: '', signedOut: '',
  }[status];

  return (
    <Screen>
      <Card style={{ gap: 6 }}>
        <T v="small" muted>Signed in as</T>
        <T v="bold">{session?.user.email}</T>
      </Card>
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="h2">Sync</T>
          {status === 'syncing' ? <ActivityIndicator color={c.brand} /> : null}
        </Row>
        <T color={status === 'error' ? c.danger : undefined}>{statusText}</T>
        {lastSynced ? <T v="small" muted>Last synced {new Date(lastSynced).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</T> : null}
        <Btn kind="ghost" title="Sync now" onPress={() => { void syncNow(); }} disabled={status === 'syncing'} />
      </Card>
      <Btn kind="ghost" title="Sign out" onPress={async () => { await signOut(); showToast('Signed out'); }} />
      <T v="small" muted>Signing out keeps your data on this phone. Sign in again to resume syncing.</T>

      {confirm === 'delete' ? (
        <Note>
          <T v="semibold">Delete your account?</T>
          <T v="small" muted style={{ marginTop: 4 }}>This permanently deletes your account and everything stored in the cloud. The copy on this phone stays until you reset it under Me. This can’t be undone.</T>
          {delErr ? <T v="small" color={c.danger} style={{ marginTop: 6 }}>{delErr}</T> : null}
          <Row style={{ marginTop: 10 }}>
            <Btn style={{ flex: 1 }} kind="ghost" title="Cancel" onPress={() => setConfirm(null)} />
            <Btn style={{ flex: 1 }} kind="dangerSolid" title="Delete account" disabled={busy}
              onPress={async () => {
                setBusy(true); setDelErr('');
                try { await deleteAccount(); showToast('Account deleted'); } catch (e) { setDelErr(`Couldn’t delete the account: ${e instanceof Error ? e.message : String(e)}`); }
                setBusy(false);
              }} />
          </Row>
        </Note>
      ) : (
        <View style={{ marginTop: 12 }}>
          <Btn kind="danger" title="Delete account" onPress={() => setConfirm('delete')} />
        </View>
      )}
      <T v="small" muted style={{ fontFamily: font.body }}>Your data is private to your account: the database only lets each person read and change their own records.</T>
    </Screen>
  );
}
