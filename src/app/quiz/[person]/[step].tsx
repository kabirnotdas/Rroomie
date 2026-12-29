import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/Button';
import { canBeDealBreaker, DealBreaker, Picks, Tiles } from '../../../components/Choices';
import { Slider } from '../../../components/Slider';
import { House } from '../../../home/House';
import { firstUnanswered, isAnswered, isPick, roomNames, steps, withAnswer } from '../../../matching/questionnaire.ts';
import type { Question } from '../../../matching/questionnaire.ts';
import { isLive } from '../../../backend/config';
import { messageOf, updateProfile } from '../../../backend/api';
import { useSession } from '../../../state/SessionContext';
import { useProfiles } from '../../../state/ProfilesContext';
import { colors } from '../../../theme/colors';
import { display } from '../../../theme/fonts';

// The questions. The house stays on screen and only the step number changes,
// so the camera can move from room to room.
export default function QuizScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ person: string; step: string }>();
  const { profiles, setProfile } = useProfiles();
  const session = useSession();
  const [problem, setProblem] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const person = params.person === 'friend' ? 'friend' : 'you';
  const number = Number(params.step);
  const step = steps[number - 1];

  const goTo = (target: number) => {
    clearTimeout(timer.current);
    setProblem('');
    router.setParams({ person, step: String(target) });
  };
  const back = () => (number > 1 ? goTo(number - 1) : router.back());

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [number]);
  // Android's own back button goes to the previous question.
  const latestBack = useRef(back);
  latestBack.current = back;
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      latestBack.current();
      return true;
    });
    return () => listener.remove();
  }, []);

  if (!step) return <Redirect href="/" />;

  const profile = profiles[person];
  const answered = isAnswered(step, profile);
  const isLast = number === steps.length;
  const isWide = width >= 840;

  const next = async () => {
    if (!answered && !step.optional) return setProblem('Pick something first, then we’ll move on.');
    if (!isLast) return goTo(number + 1);
    return finish();
  };
  const finish = async () => {
    clearTimeout(timer.current);
    const missing = firstUnanswered(profile);
    if (missing >= 0) return goTo(missing + 1);
    if (!isLive) return router.push(person === 'you' ? '/handover' : '/result');
    if (!session.profile) return router.push('/signup');
    try {
      await updateProfile(session.profile.id, { home: profile });
      await session.refresh();
      router.push('/discover');
    } catch (error) {
      setProblem(messageOf(error));
    }
  };

  const choose = (question: Question, answer: number) => {
    setProblem('');
    setProfile(person, withAnswer(profile, question.id, answer));
    clearTimeout(timer.current);
    // Tiles move on by themselves, after a moment to see the room change.
    // They wait if there is a deal-breaker to consider.
    if (question.style === 'tiles' && !isLast && !canBeDealBreaker(question, answer)) {
      timer.current = setTimeout(() => goTo(number + 1), 750);
    }
  };

  const roomSteps = steps.filter(({ room }) => room === step.room);
  const doneInRoom = roomSteps.indexOf(step) + 1;
  const firstRent = step.id === 'rentMax' ? (profile.answers.rentMin ?? 0) : 0;

  const field = isPick(step) ? (
    <Picks
      question={step}
      picked={profile.picks[step.id] ?? []}
      onPick={(picked) => {
        setProblem('');
        setProfile(person, { ...profile, picks: { ...profile.picks, [step.id]: picked } });
      }}
    />
  ) : (
    <>
      {step.style === 'tiles' ? (
        <Tiles question={step} answer={profile.answers[step.id]} onAnswer={(answer) => choose(step, answer)} />
      ) : step.options.length - firstRent > 1 ? (
        // The highest rent starts from the lowest rent already chosen.
        <Slider
          label={step.prompt}
          options={step.options.slice(firstRent)}
          value={answered ? profile.answers[step.id]! - firstRent : undefined}
          onChange={(value) => choose(step, value + firstRent)}
        />
      ) : (
        <Tiles
          question={{ ...step, options: step.options.slice(firstRent) }}
          answer={answered ? 0 : undefined}
          onAnswer={() => choose(step, firstRent)}
        />
      )}
      {canBeDealBreaker(step, profile.answers[step.id]) ? (
        <DealBreaker
          label={step.dealBreaker!.label}
          on={profile.dealBreakers[step.id] ?? false}
          onChange={(on) =>
            setProfile(person, { ...profile, dealBreakers: { ...profile.dealBreakers, [step.id]: on } })
          }
        />
      ) : null}
    </>
  );

  return (
    <View style={[styles.screen, isWide && styles.screenWide]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={isWide ? styles.sceneWide : { height: Math.min(300, height * 0.34) + insets.top }}>
        <House profile={profile} room={step.room} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={back}
          style={[styles.back, { top: insets.top + 12 }]}
        >
          <Text style={styles.backArrow}>←</Text>
        </Pressable>
      </View>
      <View style={[styles.panel, isWide && styles.panelWide]}>
        <ScrollView ref={scroll} style={styles.scroll} contentContainerStyle={[styles.content, isWide && styles.contentWide]}>
          <View style={styles.where}>
            <Text style={styles.room}>
              {person === 'you' ? roomNames[step.room] : `Your friend’s ${roomNames[step.room].toLowerCase()}`}
            </Text>
            <View style={styles.dots} role="img" aria-label={`Question ${doneInRoom} of ${roomSteps.length} in this room`}>
              {roomSteps.map(({ id }, index) => (
                <View key={id} style={[styles.dot, index < doneInRoom && styles.dotDone]} />
              ))}
            </View>
          </View>
          <Text style={styles.prompt} accessibilityRole="header">
            {step.prompt}
          </Text>
          {step.hint ? <Text style={styles.hint}>{step.hint}</Text> : null}
          <View key={step.id} style={styles.field}>
            {field}
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          {problem ? (
            <Text style={styles.problem} accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
          <Button
            label={isLast ? 'See my home' : step.optional && !answered ? 'Skip' : 'Next'}
            onPress={next}
          />
          {session.profile && !isLast ? <Button label="Save and finish" variant="secondary" onPress={finish} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenWide: { flexDirection: 'row' },
  sceneWide: { flex: 1.15 },
  back: {
    position: 'absolute',
    left: 14,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { fontSize: 22, lineHeight: 28, color: colors.primary },
  panel: { flex: 1 },
  panelWide: { justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, paddingBottom: 12 },
  contentWide: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 40, paddingVertical: 40 },
  where: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  room: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: colors.primary },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.outline },
  dotDone: { backgroundColor: colors.primary },
  prompt: { fontFamily: display, marginTop: 6, fontSize: 23, lineHeight: 31, fontWeight: '700', color: colors.text },
  hint: { marginTop: 4, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  field: { marginTop: 18 },
  footer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  problem: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.danger },
});
