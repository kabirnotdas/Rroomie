import { StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';

// Two front doors side by side: two people, one home.
// It is decoration only, so screen readers skip it.
export function TwoDoors({ height }: { height: number }) {
  const width = height * 0.56;
  const door = { width, height, borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2 };
  const shortDoor = { ...door, height: height * 0.84 };

  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.door, styles.left, door]}>
        <View style={[styles.knob, styles.leftKnob]} />
      </View>
      <View style={[styles.door, styles.right, shortDoor]}>
        <View style={[styles.knob, styles.rightKnob]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  door: { justifyContent: 'center', paddingHorizontal: 14 },
  left: { backgroundColor: colors.primary, alignItems: 'flex-end' },
  right: { backgroundColor: colors.lilac, alignItems: 'flex-start' },
  knob: { width: 10, height: 10, borderRadius: 5, marginTop: 40 },
  leftKnob: { backgroundColor: colors.lilac },
  rightKnob: { backgroundColor: colors.primary },
});
