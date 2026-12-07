import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, usePalette } from './theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export const tap = () => {
  Haptics.selectionAsync().catch(() => {});
};

/** A screen: scrolling content plus one pinned main action at the bottom. */
export function Screen({
  children,
  action,
  scroll = true,
  topInset = true,
}: {
  children: ReactNode;
  action?: ReactNode;
  scroll?: boolean;
  topInset?: boolean;
}) {
  const colors = usePalette();
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 20, paddingTop: topInset ? insets.top + 16 : 16, paddingBottom: 32, gap: 16 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1, padding: 20, paddingTop: topInset ? insets.top + 16 : 16, gap: 16 }}>{children}</View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {body}
      {action ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 4, backgroundColor: colors.background }}>
          {action}
        </View>
      ) : null}
    </View>
  );
}

export function MainButton({
  label,
  onPress,
  busy = false,
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
}) {
  const colors = usePalette();
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.main,
        { backgroundColor: colors.accent, opacity: off ? 0.5 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={colors.onAccent} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {icon ? <Feather name={icon} size={20} color={colors.onAccent} /> : null}
          <Text style={{ color: colors.onAccent, fontFamily: fonts.label, fontSize: 17 }}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function TextButton({ label, onPress, tone = 'muted', icon }: { label: string; onPress: () => void; tone?: 'muted' | 'danger' | 'text'; icon?: IconName }) {
  const colors = usePalette();
  const color = tone === 'danger' ? colors.danger : tone === 'text' ? colors.text : colors.textMuted;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
      {icon ? <Feather name={icon} size={16} color={color} /> : null}
      <Text style={{ color, fontFamily: fonts.label, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const colors = usePalette();
  const base = [styles.card, { backgroundColor: colors.surface }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }]}>
      {children}
    </Pressable>
  );
}

type TextProps = { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };

export function Kicker({ children, style }: TextProps) {
  const colors = usePalette();
  return <Text style={[{ color: colors.accent, fontFamily: fonts.label, fontSize: 13, letterSpacing: 0.6 }, style]}>{children}</Text>;
}

export function H1({ children, style }: TextProps) {
  const colors = usePalette();
  return <Text style={[{ color: colors.text, fontFamily: fonts.heading, fontSize: 32, lineHeight: 38 }, style]}>{children}</Text>;
}

export function H2({ children, style, numberOfLines }: TextProps) {
  const colors = usePalette();
  return <Text numberOfLines={numberOfLines} style={[{ color: colors.text, fontFamily: fonts.heading, fontSize: 20, lineHeight: 26 }, style]}>{children}</Text>;
}

export function Label({ children, style, numberOfLines }: TextProps) {
  const colors = usePalette();
  return <Text numberOfLines={numberOfLines} style={[{ color: colors.text, fontFamily: fonts.label, fontSize: 15 }, style]}>{children}</Text>;
}

export function Body({ children, style }: TextProps) {
  const colors = usePalette();
  return <Text style={[{ color: colors.text, fontFamily: fonts.body, fontSize: 15, lineHeight: 22 }, style]}>{children}</Text>;
}

export function Muted({ children, style, numberOfLines }: TextProps) {
  const colors = usePalette();
  return <Text numberOfLines={numberOfLines} style={[{ color: colors.textMuted, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;
}

export function Pill({ label, icon, tone = 'raised' }: { label: string; icon?: IconName; tone?: 'raised' | 'success' | 'danger' }) {
  const colors = usePalette();
  const fg = tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.textMuted;
  return (
    <View style={[styles.pill, { backgroundColor: colors.raised }]}>
      {icon ? <Feather name={icon} size={13} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: fonts.label, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

/** A row of tappable values: effort, energy, knee pain. */
export function Scale({
  values,
  value,
  onChange,
  labels,
  dangerFrom,
}: {
  values: number[];
  value: number | null;
  onChange: (v: number) => void;
  labels?: [string, string];
  dangerFrom?: number;
}) {
  const colors = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {values.map((v) => {
          const selected = v === value;
          const danger = dangerFrom !== undefined && v >= dangerFrom;
          const bg = selected ? (danger ? colors.danger : colors.accent) : colors.raised;
          const fg = selected ? colors.onAccent : colors.text;
          return (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                tap();
                onChange(v);
              }}
              style={[styles.scaleCell, { backgroundColor: bg }]}
            >
              <Text style={{ color: fg, fontFamily: fonts.label, fontSize: 15 }}>{v}</Text>
            </Pressable>
          );
        })}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Muted style={{ fontSize: 12 }}>{labels[0]}</Muted>
          <Muted style={{ fontSize: 12 }}>{labels[1]}</Muted>
        </View>
      ) : null}
    </View>
  );
}

/** − value + with a big number. Tap the number to type it. */
export function Stepper({
  value,
  onChange,
  step,
  min = 0,
  max = 999,
  format,
  caption,
  decimals = true,
}: {
  value: number;
  onChange: (v: number) => void;
  step: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
  caption?: string;
  decimals?: boolean;
}) {
  const colors = usePalette();
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  const commit = () => {
    if (draft == null) return;
    const parsed = Number(draft.replace(',', '.'));
    if (draft.trim() !== '' && Number.isFinite(parsed)) onChange(clamp(decimals ? parsed : Math.round(parsed)));
    setDraft(null);
  };
  const button = (icon: IconName, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta < 0 ? 'Less' : 'More'}${caption ? ` ${caption}` : ''}`}
      onPress={() => {
        tap();
        setDraft(null);
        onChange(clamp(value + delta));
      }}
      style={({ pressed }) => [styles.stepBtn, { backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 }]}
    >
      <Feather name={icon} size={22} color={colors.text} />
    </Pressable>
  );
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {button('minus', -step)}
        <TextInput
          value={draft ?? (format ? format(value) : String(value))}
          onFocus={() => setDraft(String(value))}
          onChangeText={setDraft}
          onEndEditing={commit}
          onSubmitEditing={commit}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          returnKeyType="done"
          accessibilityLabel={caption ?? 'Value'}
          style={{
            minWidth: 76,
            paddingVertical: 4,
            paddingHorizontal: 6,
            borderRadius: 10,
            textAlign: 'center',
            color: colors.text,
            backgroundColor: draft != null ? colors.raised : 'transparent',
            fontFamily: fonts.heading,
            fontSize: 28,
          }}
        />
        {button('plus', step)}
      </View>
      {caption ? <Muted style={{ fontSize: 12 }}>{caption}</Muted> : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

export function Icon({ name, size = 18, color }: { name: IconName; size?: number; color?: string }) {
  const colors = usePalette();
  return <Feather name={name} size={size} color={color ?? colors.textMuted} />;
}

const styles = StyleSheet.create({
  main: { height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 20, padding: 18, gap: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, alignSelf: 'flex-start' },
  scaleCell: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepBtn: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
