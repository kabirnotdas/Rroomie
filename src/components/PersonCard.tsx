import { Platform, StyleSheet, Text, View } from 'react-native';

import type { Person } from '../backend/api';
import { questions } from '../matching/questionnaire.ts';
import type { QuestionId } from '../matching/questionnaire.ts';
import { PhotoViewer } from '../photos/PhotoViewer';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';
import { Icon } from './Icon';

export const topicOf = (id: QuestionId) => (id === 'rentMax' ? 'Monthly rent' : questions[id].topic);
const distanceText = (km: number) => (km < 3 ? 'Less than 3 km away' : `About ${km} km away`);

function Section({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const list = (ids: QuestionId[] = []) => ids.map(topicOf).join(', ');

// Someone's profile: a tall photo with their name on it, and the details below.
export function PersonCard({ person, photoHeight }: { person: Person; photoHeight: number }) {
  const { name, answers, areas, otherAreas } = person;
  const answer = (id: QuestionId) => {
    const value = answers[id];
    return value === undefined ? null : questions[id].options[value];
  };
  const place = areas.length > 0 ? `Also wants ${areas.slice(0, 2).join(' or ')}` : `Wants ${otherAreas.slice(0, 2).join(' or ')}`;
  const facts: [label: string, value: string | null][] = [
    ['Flat', ['Has one, needs a flatmate', 'Has one, or will look together', 'Wants to look together'][answers.situation ?? 1]],
    ['Rent', `${answer('rentMin')} to ${answer('rentMax')} a month`],
    ['Moving', answer('moveIn')],
    ['Goes to bed', answer('bedtime')],
    ['Wakes up', answer('wakeTime')],
    ['Works from', answer('workMode')],
    ['Own room', answer('roomTidiness')],
    ['Cooks', answer('cooking')],
    ['Parties at home', answer('parties')],
    ['Languages you share', person.languages.join(', ') || null],
  ];
  return (
    <View style={styles.card}>
      <View>
        <PhotoViewer files={person.photos} name={name} height={photoHeight} />
        <View style={[styles.shade, shadeImage]} pointerEvents="none">
          <View style={styles.tags}>
            {person.score === undefined ? null : <Text style={[styles.tag, styles.match]}>{person.score}% match</Text>}
            {areas.length === 0 ? <Text style={styles.tag}>Different area</Text> : null}
          </View>
          <Text style={styles.name} accessibilityRole="header">
            {name}, {person.age}
          </Text>
          <Text style={styles.onPhoto}>{person.occupation}</Text>
          <Text style={styles.onPhoto}>{place}</Text>
        </View>
      </View>
      <View style={styles.words}>
        {person.score === undefined ? null : (
          <View style={styles.scoreRow}>
            <Text style={styles.score}>{person.score}%</Text>
            <Text style={styles.scoreNote}>of how you both live lines up. It’s an estimate, not a promise.</Text>
          </View>
        )}
        {person.photosChecked ? (
          <View style={styles.checked}>
            <Icon name="tick" size={18} color={colors.text} />
            <Text style={styles.checkedText}>Photos checked with a live selfie. This isn’t an ID check.</Text>
          </View>
        ) : null}
        {person.bio ? <Text style={styles.bio}>{person.bio}</Text> : null}
        {person.different?.length ? <Section title="Talk about this first">{list(person.different)}</Section> : null}
        {person.similar?.length ? <Section title="You’re alike on">{list(person.similar)}</Section> : null}
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            How {name} lives
          </Text>
          {facts.map(([label, value]) =>
            value ? (
              <View key={label} style={styles.fact}>
                <Text style={styles.factLabel}>{label}</Text>
                <Text style={styles.factValue}>{value}</Text>
              </View>
            ) : null,
          )}
        </View>
        {person.interests.length > 0 ? <Section title="Enjoys">{person.interests.join(', ')}</Section> : null}
        {areas.length > 0 ? <Section title="Areas you both picked">{areas.join(', ')}</Section> : null}
        {areas.length === 0 ? <Section title="Wants to live in">{otherAreas.join(', ')}</Section> : null}
        {person.hometown ? <Section title="Grew up in">{person.hometown}</Section> : null}
        {person.distance === null ? null : <Section title="Right now">{distanceText(person.distance)}</Section>}
      </View>
    </View>
  );
}

// The browser and the phone app use different names for the same setting.
const fade = 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.78))';
const shadeImage = Platform.OS === 'web' ? ({ backgroundImage: fade } as object) : { experimental_backgroundImage: fade };

const onPhoto = { color: '#FFFFFF' }; // photos are dark at the bottom in both modes
const styles = StyleSheet.create({
  card: { backgroundColor: colors.background },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 90,
    paddingBottom: 28,
  },
  tags: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  match: { backgroundColor: colors.accent },
  tag: {
    borderRadius: 6,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 3,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: '#151515',
    backgroundColor: '#FFFFFF',
  },
  name: { ...onPhoto, fontFamily: display, fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 },
  onPhoto: { ...onPhoto, fontSize: 17, lineHeight: 24, fontWeight: '500' },
  words: { padding: 20, paddingBottom: 8 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  score: { fontFamily: display, fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1.5, color: colors.text },
  scoreNote: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  checked: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  checkedText: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.text },
  bio: { marginTop: 22, fontFamily: display, fontSize: 21, lineHeight: 30, fontWeight: '500', color: colors.text },
  section: { marginTop: 28 },
  heading: { marginBottom: 4, fontFamily: display, fontSize: 18, lineHeight: 25, fontWeight: '700', color: colors.text },
  text: { fontSize: 17, lineHeight: 26, color: colors.text },
  fact: { flexDirection: 'row', gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.soft },
  factLabel: { width: 132, fontSize: 16, lineHeight: 23, color: colors.textMuted },
  factValue: { flex: 1, fontSize: 16, lineHeight: 23, fontWeight: '500', color: colors.text },
});
