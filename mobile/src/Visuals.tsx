import React from 'react';
import { Pressable, Text, View, StyleSheet, Switch } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

export const c = {
  bg: '#F6F8F3',
  ink: '#103C32',
  lime: '#D5F684',
  muted: '#566E65',
  tint: '#E4EDE4',
  line: '#DFE7DE',
  white: '#FFFFFF',
  peach: '#FFE6D4',
  orange: '#A6431A',
};
const paths: Record<string, string> = {
  near: 'M12 22s8-7.6 8-13a8 8 0 0 0-16 0c0 5.4 8 13 8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  list: 'M3 6l2 2 4-5M12 6h9M3 13l2 2 4-5M12 13h9M3 20l2 2 4-5M12 20h9',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 1 6 3 8H3c2-2 3-3 3-8ZM10 21q2 2 4 0M12 2v1',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M4 13l5 5L20 6',
  filter:
    'M3 7h10m4 0h4M3 17h4m4 0h10M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  close: 'M5 5l14 14M19 5 5 19',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  leaf: 'M3 20C3 7 9 4 21 3c0 14-5 19-18 17ZM4 20 16 9',
  coffee: 'M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 0 1 0 6h-2M7 2q-2 2 0 4m5-4q-2 2 0 4',
  milk: 'M5 8l4-5h7l3 5v13H5ZM5 8h14M14 8l2-5M14 8v13M8 13h3m-3 3h3',
  oil: 'M10 3h4v5l3 4v9H7v-9l3-4ZM9 3h6M8 13h8M8 18h8',
  pasta: 'M4 9h16l-2 12H6ZM6 9 4 3m5 6-1-7m4 7 1-7m3 7 3-6M9 14h6m-5 3h4',
  yogurt: 'M3 8h18v3H3ZM5 11l2 10h10l2-10M13 8l6-6M10 15h4',
  eggs: 'M5 21c-8-3-1-18 3-18 2 0 4 3 5 6M21 16a5 5 0 1 1-10 0c0-3 3-8 5-8s5 5 5 8Z',
  banana: 'M17 3h4c-1 3 1 6-1 11S9 23 3 18v-2c6 1 16-6 14-13ZM5 18c7 1 14-5 14-10',
  berry:
    'M12 8c8-4 10 1 7 7-5 10-9 9-14 0-3-6-1-11 7-7Zm0 0L8 2m4 6V2m0 6 5-6M8 12h.1m4 1h.1m4-1h.1M12 17h.1',
  jar: 'M6 3h12v4H6ZM7 7l-2 3v9q0 2 2 2h10q2 0 2-2v-9l-2-3M5 11h14M5 17h14',
  soap: 'M8 7V3h6v4l5 4v10H5V11ZM8 7h6M9 11h3M15 16h.1',
  bag: 'M4 7h16l1 14H3ZM8 10V6a4 4 0 0 1 8 0v4',
};
export function Icon({
  name,
  size = 22,
  color = c.ink,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name] || paths.bag}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
export function Tile({ icon }: { icon: string }) {
  const tint = ['berry', 'coffee', 'jar'].includes(icon)
    ? c.peach
    : ['eggs', 'pasta', 'banana'].includes(icon)
      ? '#FAEEC3'
      : ['milk', 'soap'].includes(icon)
        ? '#E0EEFC'
        : c.tint;
  return (
    <View
      style={{
        width: 48,
        height: 48,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tint,
      }}
    >
      <Icon name={icon} size={26} />
    </View>
  );
}
export function Rings() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -22, right: -50 }}>
      <Svg width={210} height={210}>
        {[30, 50, 72, 92, 112].map((r) => (
          <Circle key={r} cx={105} cy={105} r={r} stroke="#42765F" strokeWidth={1} fill="none" />
        ))}
        <Circle cx={80} cy={63} r={8} fill={c.lime} />
        <Circle cx={80} cy={63} r={4} fill={c.ink} />
        <Circle cx={116} cy={134} r={6} fill="#FFAB6F" />
      </Svg>
    </View>
  );
}
export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[s.chip, { backgroundColor: active ? c.ink : c.white }]}
    >
      <Text style={[s.sub, { color: active ? c.white : c.ink, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}
export function Button({
  title,
  onPress,
  quiet = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  quiet?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: quiet ? c.tint : c.ink, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={[s.title, { color: quiet ? c.ink : c.white }]}>{title}</Text>
    </Pressable>
  );
}
export function Toggle({
  label,
  value,
  change,
  disabled = false,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={change}
      disabled={disabled}
      trackColor={{ true: c.ink, false: '#BDCCC3' }}
      thumbColor={value ? c.lime : c.white}
    />
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.bg },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  row: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  wrap: { flexDirection: 'row', gap: 7, flexWrap: 'wrap', alignItems: 'center' },
  flex: { flex: 1, gap: 3 },
  title: { fontSize: 16, fontWeight: '700', color: c.ink, letterSpacing: -0.25 },
  head: { fontSize: 29, fontWeight: '800', color: c.ink, letterSpacing: -1 },
  sub: { fontSize: 13, color: c.muted, lineHeight: 19 },
  section: { fontSize: 19, fontWeight: '700', color: c.ink, letterSpacing: -0.45, marginTop: 4 },
  card: {
    backgroundColor: c.white,
    borderRadius: 22,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: c.line,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.line,
  },
  button: { padding: 16, alignItems: 'center', borderRadius: 16 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.white,
  },
  thin: { borderTopWidth: 1, borderColor: c.line, paddingTop: 13 },
  input: { flex: 1, fontSize: 16, paddingVertical: 13, color: c.ink },
  nav: {
    backgroundColor: c.white,
    flexDirection: 'row',
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 5, gap: 4 },
  hint: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: c.peach,
    color: c.orange,
    fontSize: 14,
    lineHeight: 20,
  },
});
