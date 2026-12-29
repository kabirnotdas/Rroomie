import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { Icon } from './Icon';

// A settings-style list: plain rows with a thin line between them.
export function Rows({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      {title ? (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

type RowProps = { label: string; note?: string; count?: number; danger?: boolean; disabled?: boolean; onPress: () => void };

export function Row({ label, note, count, danger = false, disabled = false, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.words}>
        <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      {count ? <Text style={styles.count}>{count}</Text> : null}
      {disabled ? null : <Icon name="next" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

type SwitchRowProps = { label: string; note?: string; on: boolean; onChange: (on: boolean) => void };

export function SwitchRow({ label, note, on, onChange }: SwitchRowProps) {
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={() => onChange(!on)}
      style={styles.row}
    >
      <View style={styles.words}>
        <Text style={styles.label}>{label}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      <View style={[styles.track, on && styles.trackOn]}>
        <View style={[styles.knob, on && styles.knobOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 32 },
  title: { marginBottom: 4, fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.soft },
  pressed: { opacity: 0.6 },
  words: { flex: 1 },
  label: { fontSize: 17, lineHeight: 24, fontWeight: '500', color: colors.text },
  danger: { color: colors.danger },
  note: { marginTop: 1, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  count: { minWidth: 26, borderRadius: 13, overflow: 'hidden', textAlign: 'center', fontSize: 14, lineHeight: 26, fontWeight: '700', color: colors.onAccent, backgroundColor: colors.accent },
  track: { width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: colors.outline },
  trackOn: { backgroundColor: colors.primary },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.card },
  knobOn: { marginLeft: 20 },
});
