import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'onAccent' | 'onAccentQuiet'; // the last two sit on marigold
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.base, styles[variant], disabled && styles.disabled, pressed && styles.pressed]}
    >
      <Text style={[styles.label, labels[variant]]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: 'transparent' },
  onAccent: { backgroundColor: colors.onAccent },
  onAccentQuiet: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
  label: { fontFamily: display, fontSize: 18, lineHeight: 25, fontWeight: '700' },
});
const labels = StyleSheet.create({
  primary: { color: colors.onPrimary },
  secondary: { color: colors.text },
  onAccent: { color: '#FFFFFF' },
  onAccentQuiet: { color: colors.onAccent },
});
