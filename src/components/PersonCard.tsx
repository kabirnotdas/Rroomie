import { StyleSheet, Text, View } from 'react-native';

import type { Person } from '../backend/api';
import { House } from '../home/House';
import { questions } from '../matching/questionnaire.ts';
import type { Profile as Home, QuestionId } from '../matching/questionnaire.ts';
import { colors, tileColors } from '../theme/colors';
import { display } from '../theme/fonts';

// Someone's house, drawn from only the answers they share publicly.
export const homeOf = ({ answers, areas, languages }: Person): Home => ({
  answers,
  dealBreakers: {},
  picks: { areas, languages },
});

export const topicOf = (id: QuestionId) => (id === 'rentMax' ? 'Monthly rent' : questions[id].topic);

export function Tags({ title, items, color }: { title: string; items: string[]; color: string }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.group}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.tags}>
        {items.map((item) => (
          <Text key={item} style={[styles.tag, { backgroundColor: color }]}>
            {item}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function PersonCard({ person, houseHeight }: { person: Person; houseHeight: number }) {
  const answer = (id: QuestionId) => {
    const value = person.answers[id];
    return value === undefined ? undefined : questions[id].options[value];
  };
  const facts = [
    ['Has a flat, needs a flatmate', 'Has a flat or will look together', 'Wants to find a flat together'][person.answers.situation ?? 1],
    `${answer('rentMin')} to ${answer('rentMax')} a month`,
    `Moving: ${answer('moveIn')?.toLowerCase()}`,
    `Lights out: ${answer('bedtime')?.replace(/^Before|^After/, (word) => word.toLowerCase())}`,
    `Works: ${answer('workMode')?.toLowerCase()}`,
  ];
  return (
    <View style={styles.card}>
      <View style={[styles.sky, { height: houseHeight }]}>
        <House profile={homeOf(person)} />
        {person.score === undefined ? null : (
          <View style={styles.badge}>
            <Text style={styles.score}>{person.score}%</Text>
            <Text style={styles.scoreNote}>match</Text>
          </View>
        )}
      </View>
      <View style={styles.words}>
        <Text style={styles.name} accessibilityRole="header">
          {person.name}, {person.age}
        </Text>
        <Text style={styles.job}>{person.occupation}</Text>
        {person.bio ? <Text style={styles.bio}>{person.bio}</Text> : null}
        <Tags title="Looking for" items={facts} color="#EFE8FC" />
        <Tags title="Areas you both like" items={person.areas} color={tileColors[0]} />
        <Tags title="Where you’re alike" items={(person.similar ?? []).map(topicOf)} color={tileColors[1]} />
        <Tags title="Worth talking about" items={(person.different ?? []).map(topicOf)} color={tileColors[2]} />
        <Tags title="Languages you both speak" items={person.languages} color={tileColors[3]} />
        <Text style={styles.caveat}>The match is an estimate from both your answers, not a guarantee.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 2, borderColor: '#E9E0FA' },
  sky: { backgroundColor: colors.night, paddingTop: 12 },
  badge: {
    position: 'absolute',
    top: 14,
    right: 14,
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 4,
    backgroundColor: '#FFC93C',
  },
  score: { fontFamily: display, fontSize: 26, lineHeight: 28, fontWeight: '800', color: colors.text },
  scoreNote: { fontSize: 13, lineHeight: 16, color: colors.text },
  words: { padding: 20 },
  name: { fontFamily: display, fontSize: 32, lineHeight: 38, fontWeight: '800', color: colors.text },
  job: { fontSize: 17, lineHeight: 24, color: colors.textMuted },
  bio: { marginTop: 10, fontSize: 17, lineHeight: 25, color: colors.text },
  group: { marginTop: 20, gap: 8 },
  heading: { fontFamily: display, fontSize: 19, lineHeight: 25, fontWeight: '700', color: colors.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { borderRadius: 16, overflow: 'hidden', paddingHorizontal: 13, paddingVertical: 6, fontSize: 15, lineHeight: 21, color: colors.text },
  caveat: { marginTop: 20, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
