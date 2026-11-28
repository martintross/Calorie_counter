import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useData } from '@/store/data';
import { startSync, useSync } from '@/store/sync';
import { useUI } from '@/store/ui';
import { font, useColors } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const c = useColors();
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold,
    Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold,
  });
  // Wait for saved data to load so the sample data never flashes before your own.
  const hydrated = useData((s) => s.hydrated);
  const syncHydrated = useSync((s) => s.hydrated);
  const ready = fontsLoaded && hydrated && syncHydrated;
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    startSync();
  }, [ready]);
  if (!ready) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line, primary: c.brand } };
  const modal = { presentation: 'modal' as const, headerTitleStyle: { fontFamily: font.display }, headerTintColor: c.brand };

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="log" options={{ ...modal, title: 'Add food' }} />
        <Stack.Screen name="food/[id]" options={{ ...modal, title: '' }} />
        <Stack.Screen name="meal-builder/index" options={{ ...modal, title: 'Create a meal' }} />
        <Stack.Screen name="meal-builder/ingredient" options={{ ...modal, title: 'Add ingredient' }} />
        <Stack.Screen name="custom-food" options={{ ...modal, title: 'Custom food' }} />
        <Stack.Screen name="exercise" options={{ ...modal, title: 'Add exercise' }} />
        <Stack.Screen name="weight" options={{ ...modal, title: 'Record weight' }} />
        <Stack.Screen name="me" options={{ ...modal, title: 'Me' }} />
        <Stack.Screen name="account" options={{ ...modal, title: 'Account' }} />
      </Stack>
      <Toast />
    </ThemeProvider>
  );
}

/** Short confirmation ("Added Egg, large") shown above the tab bar. */
function Toast() {
  const c = useColors();
  const toast = useUI((s) => s.toast);
  if (!toast) return null;
  return (
    <SafeAreaView pointerEvents="none" edges={['bottom']} style={{ position: 'absolute', left: 0, right: 0, bottom: 72, alignItems: 'center' }}>
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.ink, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '90%' }}>
        <Text numberOfLines={1} style={{ color: c.bg, fontFamily: font.semibold, fontSize: 14 }}>{toast.text}</Text>
      </View>
    </SafeAreaView>
  );
}
