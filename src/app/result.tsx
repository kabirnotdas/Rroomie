import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { compare, sharedAreas } from '../matching/compatibility.ts';
import { emptyProfile, questions } from '../matching/questionnaire.ts';
import type { Profile, QuestionId } from '../matching/questionnaire.ts';
import { useProfiles } from '../state/ProfilesContext';
import { colors } from '../theme/colors';

function answerText({ answers }: Profile, id: QuestionId): string {
  const label = (q: QuestionId) => (answers[q] === undefined ? 'Skipped' : questions[q].options[answers[q]]);
  if (id === 'rentMax') return `${label('rentMin')} to ${label('rentMax')}`;
  if (id === 'nightNoise') return `${label('nightNoise')}. Okay with: ${label('noiseTolerance')}`;
  if (id === 'pets') return `${label('pets')}. Okay with: ${label('petComfort')}`;
  if (id === 'smokes') return `${label('smokes')}. Okay with: ${label('smokingComfort')}`;
  return label(id);
}

export default function ResultScreen() {
  const router = useRouter();
  const { profiles, setProfile } = useProfiles();
  const { you, friend } = profiles;
  const result = compare(you, friend);

  const restart = () => {
    setProfile('friend', emptyProfile);
    router.dismissTo('/handover');
  };

  const list = (heading: string, ids: QuestionId[]) =>
    ids.length === 0 ? null : (
      <View style={styles.group}>
        <Text style={styles.heading} accessibilityRole="header">
          {heading}
        </Text>
        {ids.map((id) => (
          <View key={id} style={styles.card}>
            <Text style={styles.topic}>{id === 'rentMax' ? 'Monthly rent' : questions[id].topic}</Text>
            <Text style={styles.answer}>You: {answerText(you, id)}</Text>
            <Text style={styles.answer}>Friend: {answerText(friend, id)}</Text>
          </View>
        ))}
      </View>
    );

  const areas = sharedAreas(you, friend);
  const languages = (you.picks.languages ?? []).filter((language) =>
    friend.picks.languages?.includes(language),
  );

  const footer = <Button label="Try another friend" onPress={restart} />;

  if (result.kind === 'notEnoughInfo') {
    return (
      <Page
        title="Not enough information to calculate compatibility"
        intro="Too many questions were skipped to give a fair answer."
        footer={footer}
      />
    );
  }
  if (result.kind === 'ruledOut') {
    return (
      <Page
        title="Roomie wouldn’t match you two"
        intro="Something important doesn’t line up, so there’s no score."
        footer={footer}
      >
        <View style={styles.group}>
          {result.reasons.map((reason) => (
            <View key={reason} style={styles.card}>
              <Text style={styles.topic}>{reason}</Text>
            </View>
          ))}
        </View>
      </Page>
    );
  }
  return (
    <Page title="Lifestyle compatibility" footer={footer}>
      <Text style={styles.score}>{result.score}%</Text>
      <Text style={styles.answer}>
        An estimate from your answers, not a guarantee. Talk through the differences before you
        decide.
      </Text>
      <View style={styles.group}>
        <View style={styles.card}>
          <Text style={styles.topic}>Areas that suit you both</Text>
          <Text style={styles.answer}>{areas.join(', ')}</Text>
        </View>
        {languages.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.topic}>Languages you both speak</Text>
            <Text style={styles.answer}>{languages.join(', ')}</Text>
          </View>
        ) : null}
      </View>
      {list('Possible differences', result.different)}
      {list('Why you might get along', result.similar)}
    </Page>
  );
}

const styles = StyleSheet.create({
  score: { marginTop: 12, fontSize: 72, lineHeight: 84, fontWeight: '800', color: colors.primary },
  group: { marginTop: 32, gap: 10 },
  heading: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 2 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 4 },
  topic: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  answer: { fontSize: 16, lineHeight: 23, color: colors.textMuted },
});
