import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isLive } from '../backend/config';
import { Button } from '../components/Button';
import { House } from '../home/House';
import { useReduceMotion } from '../home/useReduceMotion';
import type { Profile } from '../matching/questionnaire.ts';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

// Two made-up homes for the picture, to show how different lifestyles look.
const calmHome: Profile = {
  answers: {
    situation: 0, moveIn: 2, stay: 2, rentMax: 5, bills: 0, bedtime: 0, wakeTime: 0, roomTidiness: 2,
    privacy: 1, kitchenFood: 0, cooking: 2, dishes: 3, groceries: 2, sharedCleaning: 3, parties: 0,
    nightNoise: 0, noiseTolerance: 0, alcohol: 0, friendsOver: 0, interaction: 0, smokes: 0,
    smokingComfort: 0, pets: 1, petComfort: 1, workMode: 0, workHours: 0,
  },
  dealBreakers: {},
  picks: { areas: ['Jayanagar'], languages: ['English', 'Kannada', 'Tamil'] },
};
const livelyHome: Profile = {
  answers: {
    situation: 2, moveIn: 0, stay: 0, rentMax: 7, bills: 2, bedtime: 4, wakeTime: 4, roomTidiness: 0,
    privacy: 2, kitchenFood: 2, cooking: 0, dishes: 0, groceries: 0, sharedCook: 2, houseHelp: 2,
    sharedCleaning: 0, parties: 2, nightNoise: 2, noiseTolerance: 2, alcohol: 2, friendsOver: 3,
    overnightGuests: 1, interaction: 2, smokes: 0, pets: 0, workMode: 2, workHours: 2, callsAtHome: 2,
  },
  dealBreakers: {},
  picks: { areas: ['Koramangala'], languages: ['English', 'Hindi', 'Marathi', 'Telugu', 'Punjabi'] },
};

export function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 840;
  const reduceMotion = useReduceMotion();
  const [lively, setLively] = useState(true);
  useEffect(() => {
    if (reduceMotion) return;
    const swap = setInterval(() => setLively((now) => !now), 3200);
    return () => clearInterval(swap);
  }, [reduceMotion]);

  const { status } = useSession();
  if (status === 'ready') return <Redirect href="/discover" />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, isWide && [styles.contentWide, { height: Math.max(height, 620) }]]}>
      <View
        style={[
          styles.sky,
          { paddingTop: insets.top + 16 },
          isWide ? styles.skyWide : { height: Math.max(270, height * 0.48) },
        ]}
      >
        <Text style={styles.logo}>Roomie</Text>
        <View style={styles.house}>
          <House profile={lively ? livelyHome : calmHome} />
        </View>
      </View>
      <View style={[styles.words, isWide && styles.wordsWide, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={[styles.tagline, isWide && styles.taglineWide]} accessibilityRole="header">
          Find a flatmate, not just a flat.
        </Text>
        <Text style={styles.body}>
          Build your home, meet people in Bengaluru who live like you, and find a flat to share.
        </Text>
        <View style={styles.actions}>
          <Button label="Build my home" onPress={() => router.push('/quiz/you/1')} />
          <Button label="Log In" variant="secondary" onPress={() => router.push('/login')} />
        </View>
        <Text style={styles.preview}>
          {isLive
            ? 'For adults 18 and over. Free while we’re testing in Bengaluru.'
            : 'Early preview: compare homes with a friend today. Meeting new flatmates opens soon.'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1 },
  contentWide: { flexDirection: 'row' },
  sky: { backgroundColor: colors.scene, paddingHorizontal: 20 },
  skyWide: { flex: 1.15, paddingHorizontal: 32, paddingBottom: 24 },
  logo: { fontFamily: display, fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text },
  house: { flex: 1, marginTop: 4 },
  words: { padding: 24, width: '100%', maxWidth: 520, alignSelf: 'center' },
  wordsWide: { flex: 1, maxWidth: 600, paddingHorizontal: 56, justifyContent: 'center' },
  tagline: { fontFamily: display, fontSize: 31, lineHeight: 38, fontWeight: '700', color: colors.text },
  taglineWide: { fontSize: 48, lineHeight: 56 },
  body: { marginTop: 10, fontSize: 17, lineHeight: 25, color: colors.textMuted },
  actions: { marginTop: 18, gap: 10 },
  preview: { marginTop: 14, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
