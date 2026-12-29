import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { homeType } from '../home/homeType';
import { House } from '../home/House';
import { compare, sharedAreas } from '../matching/compatibility.ts';
import { emptyProfile, questions } from '../matching/questionnaire.ts';
import type { Profile, QuestionId } from '../matching/questionnaire.ts';
import { useProfiles } from '../state/ProfilesContext';
import { colors, tileColors } from '../theme/colors';
import { display } from '../theme/fonts';

const topic = (id: QuestionId) => (id === 'rentMax' ? 'Monthly rent' : questions[id].topic);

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
  const footer = <Button label="Try another friend" onPress={restart} />;

  const picture = (
    <View style={styles.houses}>
      {[you, friend].map((profile, index) => (
        <View key={index} style={styles.side}>
          <View style={styles.house}>
            <House profile={profile} />
          </View>
          <Text style={styles.who}>{index === 0 ? 'You' : 'Your friend'}</Text>
          <Text style={styles.type}>{homeType(profile).name}</Text>
        </View>
      ))}
    </View>
  );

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
        picture={picture}
        title="Better as neighbours"
        intro="Roomie wouldn’t match you two. Something important doesn’t line up, so there’s no score."
        footer={footer}
      >
        <View style={styles.reasons}>
          {result.reasons.map((reason) => (
            <Text key={reason} style={styles.reason}>
              {reason}
            </Text>
          ))}
        </View>
      </Page>
    );
  }

  const { score, similar, different } = result;
  const languages = (you.picks.languages ?? []).filter((l) => friend.picks.languages?.includes(l));
  const verdict =
    score >= 80 ? 'You could share a home' : score >= 60 ? 'Promising, with a few talks' : 'Two very different homes';

  const tags = (heading: string, items: string[], color: string) =>
    items.length === 0 ? null : (
      <View style={styles.group}>
        <Text style={styles.heading} accessibilityRole="header">
          {heading}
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

  return (
    <Page picture={picture} title={verdict} footer={footer}>
      <View style={styles.scoreRow}>
        <Text style={styles.score}>{score}%</Text>
        <Text style={styles.caveat}>
          lifestyle compatibility. An estimate from your answers, not a guarantee.
        </Text>
      </View>
      {different.length > 0 ? (
        <View style={styles.group}>
          <Text style={styles.heading} accessibilityRole="header">
            Talk about these first
          </Text>
          {different.map((id) => (
            <View key={id} style={styles.difference}>
              <Text style={styles.topic}>{topic(id)}</Text>
              <View style={styles.versus}>
                <Text style={[styles.bubble, styles.mine]}>You: {answerText(you, id)}</Text>
                <Text style={[styles.bubble, styles.theirs]}>Friend: {answerText(friend, id)}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {tags('Where you’re alike', similar.map(topic), tileColors[1])}
      {tags('Areas that suit you both', sharedAreas(you, friend), tileColors[0])}
      {tags('Languages you both speak', languages, tileColors[3])}
    </Page>
  );
}

const styles = StyleSheet.create({
  houses: { flexDirection: 'row', gap: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  side: { flex: 1, alignItems: 'center' },
  house: { height: 215, width: '100%' },
  who: { marginTop: 8, fontSize: 14, lineHeight: 18, color: '#E4DAF8' },
  type: { fontFamily: display, fontSize: 18, lineHeight: 23, fontWeight: '700', color: '#FFF', textAlign: 'center' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  score: { fontFamily: display, fontSize: 68, lineHeight: 78, fontWeight: '800', color: colors.primary },
  caveat: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  group: { marginTop: 26, gap: 10 },
  heading: { fontFamily: display, fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text },
  difference: { gap: 6, marginBottom: 6 },
  topic: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  versus: { flexDirection: 'row', gap: 8 },
  bubble: { flex: 1, borderRadius: 16, overflow: 'hidden', padding: 12, fontSize: 15, lineHeight: 21, color: colors.text },
  mine: { backgroundColor: tileColors[3], borderBottomLeftRadius: 4 },
  theirs: { backgroundColor: tileColors[2], borderBottomRightRadius: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { borderRadius: 16, overflow: 'hidden', paddingHorizontal: 13, paddingVertical: 6, fontSize: 15, lineHeight: 21, color: colors.text },
  reasons: { marginTop: 20, gap: 10 },
  reason: { borderRadius: 16, overflow: 'hidden', padding: 16, fontSize: 17, lineHeight: 23, fontWeight: '600', color: colors.text, backgroundColor: tileColors[2] },
});
