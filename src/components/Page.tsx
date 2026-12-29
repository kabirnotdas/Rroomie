import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';

type PageProps = {
  title: string;
  label?: string; // small text above the title
  intro?: string;
  progress?: number; // 0 to 1, shown as a bar at the top
  children?: ReactNode;
  footer?: ReactNode;
};

// Shared layout: a scrolling page with a title, and buttons fixed at the bottom.
export function Page({ title, label, intro, progress, children, footer }: PageProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      {progress === undefined ? null : (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      )}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {intro ? <Text style={styles.intro}>{intro}</Text> : null}
        {children}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>{footer}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
  },
  track: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lilac,
    overflow: 'hidden',
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  label: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: colors.primary, marginBottom: 4 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', color: colors.text },
  intro: { marginTop: 8, fontSize: 16, lineHeight: 24, color: colors.textMuted },
  footer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 12,
  },
});
