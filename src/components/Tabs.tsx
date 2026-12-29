import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import { Icon } from './Icon';

const tabs = [
  { path: '/discover', label: 'People', icon: 'cards' },
  { path: '/matches', label: 'Chats', icon: 'chat' },
  { path: '/me', label: 'Profile', icon: 'person' },
] as const;

export function Tabs({ current }: { current: (typeof tabs)[number]['path'] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} role="navigation">
      {tabs.map(({ path, label, icon }) => {
        const here = path === current;
        return (
          <Pressable
            key={path}
            accessibilityRole="link"
            aria-current={here ? 'page' : undefined}
            onPress={() => !here && router.replace(path)}
            style={styles.tab}
          >
            <Icon name={icon} color={here ? colors.text : colors.textMuted} filled={here} />
            <Text style={[styles.label, here && styles.current]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.soft },
  tab: { flex: 1, maxWidth: 160, height: 58, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '500', color: colors.textMuted },
  current: { color: colors.text, fontWeight: '700' },
});
