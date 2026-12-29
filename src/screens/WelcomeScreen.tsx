import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { TwoDoors } from '../components/TwoDoors';
import { colors } from '../theme/colors';

export function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // Phones stack everything. Wide screens put the doors beside the text.
  const isWide = width >= 840;
  const doorHeight = isWide
    ? Math.min(height * 0.62, width * 0.34, 520)
    : Math.min(Math.max(height * 0.25, 120), 230);

  const words = (
    <View>
      <Text style={[styles.tagline, isWide && styles.taglineWide]} accessibilityRole="header">
        Find a flatmate, not just a flat.
      </Text>
      <Text style={styles.body}>Your next home should feel right.</Text>
      <Text style={styles.body}>Discover people whose lifestyle matches yours.</Text>
    </View>
  );
  const actions = (
    <View style={[styles.actions, isWide && styles.actionsWide]}>
      <Button label="Get Started" onPress={() => router.push('/quiz/you/1')} />
      <Button label="Log In" variant="secondary" onPress={() => router.push('/login')} />
      <Text style={styles.preview}>
        Early preview for Bengaluru: compare lifestyles with a friend. Meeting new flatmates comes next.
      </Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        isWide && styles.contentWide,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={styles.logo}>ROOMIE</Text>
      {isWide ? (
        <View style={styles.columns}>
          <View style={styles.wordsColumn}>
            {words}
            {actions}
          </View>
          <TwoDoors height={doorHeight} />
        </View>
      ) : (
        <>
          <View style={styles.middle}>
            <TwoDoors height={doorHeight} />
            <View style={styles.wordsBelow}>{words}</View>
          </View>
          {actions}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  contentWide: { maxWidth: 1160, paddingHorizontal: 40 },
  logo: { fontSize: 20, fontWeight: '800', letterSpacing: 3, color: colors.primary },
  middle: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  wordsBelow: { marginTop: 32 },
  columns: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 48,
    paddingVertical: 24,
  },
  wordsColumn: { flex: 1, maxWidth: 520 },
  tagline: {
    marginBottom: 14,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: colors.text,
  },
  taglineWide: { fontSize: 56, lineHeight: 62, letterSpacing: -1, marginBottom: 20 },
  body: { fontSize: 17, lineHeight: 26, color: colors.textMuted },
  actions: { gap: 12 },
  actionsWide: { marginTop: 32, maxWidth: 360 },
  preview: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
