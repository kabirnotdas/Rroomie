import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

const tabs = [
  { path: '/discover', label: 'Discover' },
  { path: '/matches', label: 'Matches' },
  { path: '/me', label: 'My profile' },
] as const;

export function Tabs({ current }: { current: (typeof tabs)[number]['path'] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 6 }]} role="navigation">
      {tabs.map(({ path, label }) => (
        <Pressable
          key={path}
          accessibilityRole="link"
          aria-current={path === current ? 'page' : undefined}
          onPress={() => path !== current && router.replace(path)}
          style={styles.tab}
        >
          <Text style={[styles.label, path === current && styles.current]}>{label}</Text>
          <View style={[styles.mark, path === current && styles.markOn]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', backgroundColor: colors.card, paddingTop: 6 },
  tab: { flex: 1, maxWidth: 180, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: display, fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.textMuted },
  current: { color: colors.primary, fontWeight: '700' },
  mark: { marginTop: 3, width: 28, height: 4, borderRadius: 2 },
  markOn: { backgroundColor: colors.primary },
});
