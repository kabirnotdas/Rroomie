import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

type PageProps = {
  picture?: ReactNode; // shown above the title, edge to edge
  title: string;
  intro?: string;
  children?: ReactNode;
  footer?: ReactNode;
  tabs?: ReactNode; // the bar for moving between the main screens
};

// Shared layout: a scrolling page with a title, and buttons fixed at the bottom.
export function Page({ picture, title, intro, children, footer, tabs }: PageProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        {picture ? <View style={styles.sky}>{picture}</View> : null}
        <View style={styles.content}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {intro ? <Text style={styles.intro}>{intro}</Text> : null}
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: (tabs ? 0 : insets.bottom) + 16 }]}>{footer}</View>
      ) : null}
      {tabs}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  sky: { backgroundColor: colors.scene },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingBottom: 32 },
  title: { fontFamily: display, fontSize: 32, lineHeight: 37, fontWeight: '800', letterSpacing: -0.8, color: colors.text },
  intro: { marginTop: 8, fontSize: 17, lineHeight: 25, color: colors.textMuted },
  footer: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, gap: 4 },
});
