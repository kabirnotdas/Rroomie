import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

import { colors } from '../theme/colors';

type FieldProps = TextInputProps & { label: string; hint?: string; hideLabel?: boolean };

export function Field({ label, hint, hideLabel = false, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      {hideLabel ? null : <Text style={styles.label}>{label}</Text>}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        {...input}
        style={[styles.input, input.multiline && styles.multiline, style]}
      />
    </View>
  );
}

export function Problem({ children }: { children: string }) {
  return children ? (
    <Text style={styles.problem} role="alert">
      {children}
    </Text>
  ) : null;
}

const styles = StyleSheet.create({
  field: { marginTop: 18 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  hint: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  input: {
    marginTop: 6,
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: colors.soft,
    paddingHorizontal: 16,
    fontSize: 18,
    color: colors.text,
  },
  multiline: { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' },
  problem: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.danger },
});
