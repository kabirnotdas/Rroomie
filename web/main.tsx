// Starting point of the published web page. It shows the same screens as the app.
import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ChatScreen from '../src/app/chat/[id]';
import DiscoverScreen from '../src/app/discover';
import HandoverScreen from '../src/app/handover';
import WelcomeScreen from '../src/app/index';
import LoginScreen from '../src/app/login';
import MatchesScreen from '../src/app/matches';
import MeScreen from '../src/app/me';
import PhotosScreen from '../src/app/photos';
import PrivacyScreen from '../src/app/privacy';
import QuizScreen from '../src/app/quiz/[person]/[step]';
import ReportsScreen from '../src/app/reports';
import ResultScreen from '../src/app/result';
import ReviewScreen from '../src/app/review';
import SelfieScreen from '../src/app/selfie';
import SignupScreen from '../src/app/signup';
import { ProfilesProvider } from '../src/state/ProfilesContext';
import { emptyProfile } from '../src/matching/questionnaire.ts';
import type { Profiles } from '../src/state/ProfilesContext';
import { SessionProvider } from '../src/state/SessionContext';
import { Icon } from '../src/components/Icon';
import { colors } from '../src/theme/colors';
import { currentRoute, RouteContext, useRoute } from './router';

function screenFor(route: string) {
  if (route.startsWith('quiz-')) return <QuizScreen key={route.split('-')[1]} />;
  if (route.startsWith('chat-')) return <ChatScreen key={route} />;
  if (route === 'login') return <LoginScreen />;
  if (route === 'signup') return <SignupScreen />;
  if (route === 'discover') return <DiscoverScreen />;
  if (route === 'matches') return <MatchesScreen />;
  if (route === 'me') return <MeScreen />;
  if (route === 'photos') return <PhotosScreen />;
  if (route === 'selfie') return <SelfieScreen />;
  if (route === 'reports') return <ReportsScreen />;
  if (route === 'review') return <ReviewScreen />;
  if (route === 'privacy') return <PrivacyScreen />;
  if (route === 'handover') return <HandoverScreen />;
  if (route === 'result') return <ResultScreen />;
  return null;
}

function Site() {
  const route = useRoute();
  const screen = screenFor(route);
  if (!screen) return <WelcomeScreen />;
  // Main screens have tabs, and these two draw their own back button.
  if (['discover', 'matches', 'me'].includes(route)) return screen;
  if (/^(quiz|chat)-/.test(route)) return <RouteContext.Provider value={route}>{screen}</RouteContext.Provider>;
  return (
    <>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => history.back()}
          style={styles.back}
        >
          <Icon name="back" color={colors.text} />
        </Pressable>
      </View>
      {screen}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.background, paddingHorizontal: 10, paddingTop: 10 },
  back: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
        <SessionProvider>
          <Site />
        </SessionProvider>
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
  // Without saved answers, a link into the middle of the questions starts at the beginning.
  const needsAnswers = /^(quiz|handover|result)/.test(route);
  const target = profiles || !needsAnswers ? route : '';
  if (target !== currentRoute()) history.replaceState(null, '', `#${target}`);
  createRoot(document.getElementById('root')!).render(<Root saved={{ profiles }} />);
}
if (hot?.ready) hot.ready(start);
else start(hot?.data);
