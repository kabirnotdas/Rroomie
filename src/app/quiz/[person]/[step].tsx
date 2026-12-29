import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Page } from '../../../components/Page';
import { canBeDealBreaker, MultiChoice, SingleChoice } from '../../../components/QuestionField';
import { firstUnanswered, isAnswered, isPick, steps, withAnswer } from '../../../matching/questionnaire.ts';
import type { Question } from '../../../matching/questionnaire.ts';
import { useProfiles } from '../../../state/ProfilesContext';
import { colors } from '../../../theme/colors';

// One question. /quiz/you/1 is your first question.
export default function QuizScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ person: string; step: string }>();
  const { profiles, setProfile } = useProfiles();
  const [showProblem, setShowProblem] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const person = params.person === 'friend' ? 'friend' : 'you';
  const number = Number(params.step);
  const step = steps[number - 1];
  if (!step) return <Redirect href="/" />;

  const profile = profiles[person];
  const answered = isAnswered(step, profile);
  const isLast = number === steps.length;

  const goTo = (target: number) => router.push(`/quiz/${person}/${target}`);

  const next = () => {
    if (!answered && !step.optional) return setShowProblem(true);
    if (!isLast) return goTo(number + 1);
    const missing = firstUnanswered(profile);
    if (missing >= 0) return goTo(missing + 1);
    router.push(person === 'you' ? '/handover' : '/result');
  };

  const choose = (question: Question, answer: number) => {
    setShowProblem(false);
    setProfile(person, withAnswer(profile, question.id, answer));
    // Move on by itself, with a short pause so the choice is visible.
    // Stay if there is a deal-breaker to consider.
    clearTimeout(timer.current);
    if (!isLast && !canBeDealBreaker(question, answer)) {
      timer.current = setTimeout(() => goTo(number + 1), 220);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{ title: `${person === 'you' ? 'You' : 'Your friend'}: ${number} of ${steps.length}` }}
      />
      <Page
        progress={number / steps.length}
        label={step.section}
        title={step.prompt}
        intro={step.hint}
        footer={
          <>
            {showProblem ? (
              <Text style={styles.problem} accessibilityLiveRegion="polite">
                Please choose an answer to continue.
              </Text>
            ) : null}
            <Button
              label={isLast ? 'Finish' : step.optional && !answered ? 'Skip' : 'Continue'}
              onPress={next}
            />
          </>
        }
      >
        <View>
          {isPick(step) ? (
            <MultiChoice
              question={step}
              picked={profile.picks[step.id] ?? []}
              onPick={(picked) => {
                setShowProblem(false);
                setProfile(person, { ...profile, picks: { ...profile.picks, [step.id]: picked } });
              }}
            />
          ) : (
            <SingleChoice
              question={step}
              answer={profile.answers[step.id]}
              firstOption={step.id === 'rentMax' ? (profile.answers.rentMin ?? 0) : 0}
              isDealBreaker={profile.dealBreakers[step.id] ?? false}
              onAnswer={(answer) => choose(step, answer)}
              onDealBreaker={(on) =>
                setProfile(person, {
                  ...profile,
                  dealBreakers: { ...profile.dealBreakers, [step.id]: on },
                })
              }
            />
          )}
        </View>
      </Page>
    </>
  );
}

const styles = StyleSheet.create({
  problem: { fontSize: 15, lineHeight: 21, color: colors.primary, fontWeight: '600' },
});
