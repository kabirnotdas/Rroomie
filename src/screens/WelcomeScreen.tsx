import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isLive } from '../backend/config';
import { Button } from '../components/Button';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

export function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { status } = useSession();
  if (status === 'ready') return <Redirect href="/discover" />;

  // The headline fills the width on phones and stops growing on computers.
  const size = Math.min(104, width * 0.178);
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
    >
      <Text style={styles.logo}>Roomie</Text>
      <View style={styles.middle}>
        <Text style={[styles.tagline, { fontSize: size, lineHeight: size * 0.96 }]} accessibilityRole="header">
          Find a flatmate, not just a flat.
        </Text>
        <Text style={styles.body}>
          Tell us how you live. Meet people in Bengaluru who live the same way. If you both like each other, chat and find a flat
          together.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button label="Get started" variant="onAccent" onPress={() => router.push('/quiz/you/1')} />
        <Button label="Log In" variant="onAccentQuiet" onPress={() => router.push('/login')} />
        <Text style={styles.small}>
          {isLive
            ? 'For adults 18 and over. Free while we’re testing in Bengaluru.'
            : 'Early preview: compare homes with a friend today. Meeting new flatmates opens soon.'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.accent },
  content: { flexGrow: 1, width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 24 },
  logo: { fontFamily: display, fontSize: 24, lineHeight: 30, fontWeight: '900', letterSpacing: -0.6, color: colors.onAccent },
  middle: { flex: 1, justifyContent: 'center', paddingVertical: 32 },
  tagline: { fontFamily: display, fontWeight: '900', letterSpacing: -2.5, color: colors.onAccent },
  body: { marginTop: 22, maxWidth: 480, fontSize: 19, lineHeight: 28, fontWeight: '500', color: colors.onAccent },
  actions: { width: '100%', maxWidth: 420, gap: 4 },
  small: { marginTop: 8, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.onAccent },
});
