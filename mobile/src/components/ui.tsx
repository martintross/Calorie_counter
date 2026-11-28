// Small building blocks shared by every screen. All colors come from the theme so both modes work.
import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import {
  Platform, Pressable, ScrollView, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';

import { font, useColors } from '@/theme';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

type TVariant = 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'big' | 'bold' | 'semibold';
export function T({ v = 'body', muted, color, style, ...rest }: TextProps & { v?: TVariant; muted?: boolean; color?: string }) {
  const c = useColors();
  const base: Record<TVariant, TextStyle> = {
    h1: { fontFamily: font.displayHeavy, fontSize: 28, letterSpacing: -0.5 },
    h2: { fontFamily: font.display, fontSize: 18, letterSpacing: -0.2 },
    h3: { fontFamily: font.display, fontSize: 16 },
    big: { fontFamily: font.displayHeavy, fontSize: 40, letterSpacing: -1, lineHeight: 44 },
    body: { fontFamily: font.body, fontSize: 15 },
    bold: { fontFamily: font.bold, fontSize: 15 },
    semibold: { fontFamily: font.semibold, fontSize: 15 },
    small: { fontFamily: font.body, fontSize: 13 },
    label: { fontFamily: font.semibold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  };
  return (
    <Text
      style={[base[v], { color: color ?? (muted || v === 'label' ? c.muted : c.ink), fontVariant: ['tabular-nums'] }, style]}
      {...rest}
    />
  );
}

export function Screen({ children, header }: { children: ReactNode; header?: ReactNode }) {
  const c = useColors();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled">
      {header}
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, pad = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean }) {
  const c = useColors();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, padding: pad ? 16 : 0, overflow: 'hidden' }, style]}>
      {children}
    </View>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

type BtnKind = 'primary' | 'ghost' | 'danger' | 'dangerSolid';
export function Btn({ title, onPress, kind = 'primary', disabled, icon, style, small }: {
  title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const c = useColors();
  const bg = { primary: c.brand, ghost: c.surface2, danger: 'transparent', dangerSolid: c.danger }[kind];
  const fg = { primary: c.brandInk, ghost: c.ink, danger: c.danger, dangerSolid: '#fff' }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: 14, paddingVertical: small ? 9 : 13, paddingHorizontal: 16,
        alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6,
        borderWidth: kind === 'danger' ? 1 : 0, borderColor: c.line, opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      }, style]}>
      {icon}
      <Text style={{ color: fg, fontFamily: font.bold, fontSize: small ? 14 : 15 }}>{title}</Text>
    </Pressable>
  );
}

/** Small pill button, e.g. "+ Add" in a meal header. */
export function Pill({ title, onPress, icon, alt, accessibilityLabel }: { title: string; onPress: () => void; icon?: ReactNode; alt?: boolean; accessibilityLabel?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title}
      onPress={() => { tap(); onPress(); }}
      hitSlop={6}
      style={({ pressed }) => ({ backgroundColor: alt ? c.surface2 : c.brandSoft, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}>
      {icon}
      {title ? <Text style={{ color: alt ? c.muted : c.brand, fontFamily: font.bold, fontSize: 13 }}>{title}</Text> : null}
    </Pressable>
  );
}

export function Chip({ title, active, onPress }: { title: string; active?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: !!active }}
      onPress={() => { tap(); onPress(); }}
      style={{ borderWidth: 1, borderColor: active ? c.brand : c.line, backgroundColor: active ? c.brand : c.surface, borderRadius: 99, paddingVertical: 7, paddingHorizontal: 13 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 13, color: active ? c.brandInk : c.ink }}>{title}</Text>
    </Pressable>
  );
}

export function Chips<V extends string | number>({ options, value, onChange }: { options: [V, string][]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map(([v, l]) => <Chip key={String(v)} title={l} active={v === value} onPress={() => onChange(v)} />)}
    </View>
  );
}

/** Segmented control. */
export function Seg<V extends string>({ options, value, onChange }: { options: { v: V; label: string; icon?: (color: string) => ReactNode }[]; value: V; onChange: (v: V) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: 12, padding: 3, gap: 3 }}>
      {options.map((o) => {
        const on = o.v === value;
        return (
          <Pressable key={o.v} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(o.v); }}
            style={{ flex: 1, borderRadius: 9, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, backgroundColor: on ? c.surface : 'transparent' }}>
            {o.icon?.(on ? c.ink : c.muted)}
            <Text style={{ fontFamily: font.semibold, fontSize: 13, color: on ? c.ink : c.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function IconBtn({ children, onPress, label, disabled, active, size = 38 }: { children: ReactNode; onPress: () => void; label: string; disabled?: boolean; active?: boolean; size?: number }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} hitSlop={6}
      onPress={() => { tap(); onPress(); }}
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: active ? c.accent : c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}>
      {children}
    </Pressable>
  );
}

export function Stepper({ value, onMinus, onPlus, small, label }: { value: string; onMinus: () => void; onPlus: () => void; small?: boolean; label: string }) {
  const c = useColors();
  const s = small ? 30 : 40;
  const b = (txt: string, fn: () => void, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => { tap(); fn(); }} hitSlop={4}
      style={{ width: s, height: s, borderRadius: small ? 9 : 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.bold, fontSize: small ? 16 : 20, color: c.ink }}>{txt}</Text>
    </Pressable>
  );
  return (
    <Row gap={small ? 4 : 10}>
      {b('−', onMinus, `Less ${label}`)}
      <Text style={{ minWidth: small ? 30 : 52, textAlign: 'center', fontFamily: font.display, fontSize: small ? 16 : 22, color: c.ink }}>{value}</Text>
      {b('+', onPlus, `More ${label}`)}
    </Row>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      {label ? <T v="small" muted style={{ fontFamily: font.semibold }}>{label}</T> : null}
      <TextInput
        // Attach the visible label so screen readers announce "Calories", not the placeholder.
        accessibilityLabel={props.accessibilityLabel ?? label}
        placeholderTextColor={c.muted}
        style={[{ borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: c.ink, fontFamily: font.body }, style]}
        {...props}
      />
    </View>
  );
}

/** A text box that saves when you leave it or press Done, so half-typed values are never stored. */
export function CommitField({ value, onCommit, ...props }: Omit<TextInputProps, 'value' | 'onChangeText'> & { label?: string; value: string; onCommit: (text: string) => void }) {
  const [text, setText] = useState(value);
  const [last, setLast] = useState(value);
  // Pick up changes made elsewhere (for example a reset) while not typing.
  if (value !== last) { setLast(value); setText(value); }
  const commit = () => { if (text !== value) onCommit(text); };
  return <Field {...props} value={text} onChangeText={setText} onBlur={commit} onSubmitEditing={commit} returnKeyType="done" />;
}

export function NumberField({ value, onCommit, decimal, ...props }: { label?: string; value: number | undefined; onCommit: (n: number) => void; decimal?: boolean; style?: StyleProp<TextStyle>; placeholder?: string }) {
  return (
    <CommitField
      {...props}
      value={value === undefined ? '' : String(value)}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      onCommit={(t) => { const n = parseFloat(t); if (!isNaN(n)) onCommit(n); }}
    />
  );
}

export function Note({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View style={{ backgroundColor: c.surface2, borderRadius: 12, padding: 12 }}>{typeof children === 'string' ? <T v="small" muted>{children}</T> : children}</View>;
}

/** Letter tile used as a food's icon. */
export function Dot({ name, accent }: { name: string; accent?: boolean }) {
  const c = useColors();
  return (
    <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: accent ? c.accent : c.brandSoft }}>
      <Text style={{ fontFamily: font.displayHeavy, fontSize: 14, color: accent ? c.accentInk : c.brand }}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

/** A tappable list row: icon, title + subtitle, value on the right. */
export function ListRow({ title, sub, right, onPress, left, first, after, star }: {
  title: string; sub?: string; right?: string; onPress?: PressableProps['onPress']; left?: ReactNode; first?: boolean; after?: ReactNode; star?: boolean;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: pressed ? c.surface2 : 'transparent' })}>
        {left}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="semibold" numberOfLines={1}>{star ? <Text style={{ color: c.accent }}>★ </Text> : null}{title}</T>
          {sub ? <T v="small" muted numberOfLines={1}>{sub}</T> : null}
        </View>
        {right ? <T v="semibold">{right}</T> : null}
      </Pressable>
      {after ? <View style={{ paddingRight: 12 }}>{after}</View> : null}
    </View>
  );
}

export function Empty({ children }: { children: string }) {
  const c = useColors();
  return <View style={{ borderTopWidth: 1, borderTopColor: c.line, borderStyle: 'dashed', paddingHorizontal: 16, paddingVertical: 12 }}><T v="small" muted>{children}</T></View>;
}
