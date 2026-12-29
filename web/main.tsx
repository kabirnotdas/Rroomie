// Starting point of the published web page. It shows the same screens as the app.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HandoverScreen from '../src/app/handover';
import WelcomeScreen from '../src/app/index';
import LoginScreen from '../src/app/login';
import QuizScreen from '../src/app/quiz/[person]/[step]';
import ResultScreen from '../src/app/result';
import { ProfilesProvider } from '../src/state/ProfilesContext';
import { emptyProfile } from '../src/matching/questionnaire.ts';
import type { Profiles } from '../src/state/ProfilesContext';
import { colors } from '../src/theme/colors';
import { currentRoute, TitleContext, useRoute } from './router';

function screenFor(route: string) {
  if (route.startsWith('quiz-')) return <QuizScreen key={route} />;
  if (route === 'login') return <LoginScreen />;
  if (route === 'handover') return <HandoverScreen />;
  if (route === 'result') return <ResultScreen />;
  return null;
}

function Site() {
  const route = useRoute();
  const [title, setTitle] = useState('');
  const screen = screenFor(route);
  if (!screen) return <WelcomeScreen />;
  return (
    <TitleContext.Provider value={setTitle}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => history.back()}
          style={styles.back}
        >
          <Text style={styles.arrow}>←</Text>
        </Pressable>
        <Text style={styles.title}>{title}</Text>
      </View>
      {screen}
    </TitleContext.Provider>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    minHeight: 60,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 24, color: colors.primary },
  title: { fontSize: 17, color: colors.primary },
});

type Saved = { route?: string; profiles?: Profiles };
// claude.hot keeps answers when a new version of the page is published.
type Hot = { data?: Saved; ready?: (start: (data: Saved) => void) => void; snapshot?: (get: () => Saved) => void };
const hot = (window as { claude?: { hot?: Hot } }).claude?.hot;

// Answers survive a refresh, and are cleared when the tab closes.
const storageKey = 'roomie-answers';
function readTab(): Saved {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
  } catch {
    return {};
  }
}
function writeTab(profiles: Profiles) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ profiles, route: currentRoute() }));
  } catch {
    // Storage can be switched off. The page still works without it.
  }
}

function Root({ saved }: { saved: Saved }) {
  const latest = useRef(saved.profiles);
  useEffect(() => {
    const save = () => latest.current && writeTab(latest.current);
    addEventListener('hashchange', save);
    hot?.snapshot?.(() => ({ route: currentRoute(), profiles: latest.current }));
    return () => removeEventListener('hashchange', save);
  }, []);
  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <ProfilesProvider initial={saved.profiles} onChange={(profiles) => { latest.current = profiles; writeTab(profiles); }}>
        <Site />
      </ProfilesProvider>
    </SafeAreaProvider>
  );
}

function start(hotData: Saved = {}) {
  const { profiles: old, route = currentRoute() } = hotData.profiles ? hotData : readTab();
  // Fill in any parts that an older version of the page didn't have.
  const profiles = old && {
    you: { ...emptyProfile, ...old.you },
    friend: { ...emptyProfile, ...old.friend },
  };
  // Without saved answers, a link into the middle starts at the beginning.
  const target = profiles ? route : '';
  if (target !== currentRoute()) history.replaceState(null, '', `#${target}`);
  createRoot(document.getElementById('root')!).render(<Root saved={{ profiles }} />);
}
if (hot?.ready) hot.ready(start);
else start(hot?.data);
