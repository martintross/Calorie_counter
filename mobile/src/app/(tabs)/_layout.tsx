// Tab bar: Today, Progress, [+], History, Nutrition. "Me" lives in the header (the round initial).
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconHistory, IconLabel, IconPlus, IconProgress, IconToday } from '@/components/icons';
import { tap } from '@/components/ui';
import { useData } from '@/store/data';
import { font, useColors } from '@/theme';

function Logo() {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.brand }}>
        <View style={{ position: 'absolute', right: -2, top: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: c.surface }} />
      </View>
      <Text style={{ fontFamily: font.displayHeavy, fontSize: 21, color: c.ink, letterSpacing: -0.4 }}>morsel</Text>
    </View>
  );
}

function MeButton() {
  const c = useColors();
  const name = useData((s) => s.profile.name);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Me: your plan and settings" hitSlop={8}
      onPress={() => { tap(); router.push('/me'); }}
      style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
      <Text style={{ fontFamily: font.displayHeavy, fontSize: 15, color: c.accentInk }}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
    </Pressable>
  );
}

function AddButton() {
  const c = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Add food"
        onPress={() => { tap(); router.push('/log'); }}
        style={({ pressed }) => ({
          width: 58, height: 58, borderRadius: 29, marginTop: -18, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center',
          shadowColor: c.brand, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6, opacity: pressed ? 0.85 : 1,
        })}>
        <IconPlus size={26} color={c.brandInk} />
      </Pressable>
    </View>
  );
}

export default function TabLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerTitle: () => <Logo />,
        headerTitleAlign: 'left',
        headerRight: () => <MeButton />,
        headerStyle: { backgroundColor: c.bg },
        headerShadowVisible: false,
        tabBarActiveTintColor: c.brand,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 58 + insets.bottom, paddingTop: 6 },
        sceneStyle: { backgroundColor: c.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: ({ color }) => <IconToday color={String(color)} /> }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: ({ color }) => <IconProgress color={String(color)} /> }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarButton: () => <AddButton /> }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: ({ color }) => <IconHistory color={String(color)} /> }} />
      <Tabs.Screen name="nutrition" options={{ title: 'Nutrition', tabBarIcon: ({ color }) => <IconLabel color={String(color)} /> }} />
    </Tabs>
  );
}
