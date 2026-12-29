import { StyleSheet, Text, View } from 'react-native';

import type { Person } from '../backend/api';
import { House } from '../home/House';
import { questions } from '../matching/questionnaire.ts';
import type { Profile as Home, QuestionId } from '../matching/questionnaire.ts';
import { PhotoViewer } from '../photos/PhotoViewer';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

// Someone's house, drawn from only the answers they share publicly.
export const homeOf = ({ answers, areas, languages }: Person): Home => ({
  answers,
  dealBreakers: {},
  picks: { areas, languages },
});

export const topicOf = (id: QuestionId) => (id === 'rentMax' ? 'Monthly rent' : questions[id].topic);

export function Tags({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.group}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.tags}>
        {items.map((item) => (
          <Text key={item} style={styles.tag}>
            {item}
          </Text>
        ))}
      </View>
    </View>
  );
}

const distanceText = (km: number) => (km < 3 ? 'Less than 3 km away' : `About ${km} km away`);

export function PersonCard({ person, photoHeight }: { person: Person; photoHeight: number }) {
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
      <View>
        <PhotoViewer files={person.photos} name={person.name} height={photoHeight} />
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
        {person.hometown ? <Text style={styles.job}>From {person.hometown}</Text> : null}
        {person.distance === null ? null : <Text style={styles.job}>{distanceText(person.distance)}</Text>}
        {person.photosChecked ? (
          <Text style={styles.checked}>✓ Photos checked. A live selfie matched them. This isn’t an ID check.</Text>
        ) : null}
        {person.bio ? <Text style={styles.bio}>{person.bio}</Text> : null}
        <Tags title="Enjoys" items={person.interests} />
        <View style={styles.group}>
          <Text style={styles.heading} accessibilityRole="header">
            How {person.name} lives
          </Text>
          <View style={styles.sky}>
            <House profile={homeOf(person)} />
          </View>
        </View>
        <Tags title="Looking for" items={facts} />
        <Tags title="Areas you both like" items={person.areas} />
        <Tags title="Where you’re alike" items={(person.similar ?? []).map(topicOf)} />
        <Tags title="Worth talking about" items={(person.different ?? []).map(topicOf)} />
        <Tags title="Languages you both speak" items={person.languages} />
        <Text style={styles.caveat}>The match is an estimate from both your answers, not a guarantee.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.outline },
  sky: { height: 220, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.scene, paddingTop: 12 },
  checked: { marginTop: 6, fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.primary },
  badge: {
    position: 'absolute',
    top: 14,
    right: 14,
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 4,
    backgroundColor: colors.primary,
  },
  score: { fontFamily: display, fontSize: 22, lineHeight: 26, fontWeight: '700', color: colors.onPrimary },
  scoreNote: { fontSize: 13, lineHeight: 16, color: colors.onPrimary },
  words: { padding: 20 },
  name: { fontFamily: display, fontSize: 26, lineHeight: 33, fontWeight: '700', color: colors.text },
  job: { fontSize: 17, lineHeight: 24, color: colors.textMuted },
  bio: { marginTop: 10, fontSize: 17, lineHeight: 25, color: colors.text },
  group: { marginTop: 20, gap: 8 },
  heading: { fontFamily: display, fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: colors.soft, borderRadius: 16, overflow: 'hidden', paddingHorizontal: 13, paddingVertical: 6, fontSize: 15, lineHeight: 21, color: colors.text },
  caveat: { marginTop: 20, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
