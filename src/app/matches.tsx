import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMatches, messageOf } from '../backend/api';
import type { Match } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Tabs } from '../components/Tabs';
import { PhotoViewer } from '../photos/PhotoViewer';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

export default function MatchesScreen() {
  return <MembersOnly>{() => <Matches />}</MembersOnly>;
}

function Matches() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const latest = await getMatches();
        if (active) setMatches(latest);
        if (active) setProblem('');
      } catch (error) {
        if (active) setProblem(messageOf(error));
      }
    };
    load();
    const timer = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const none = matches?.length === 0;
  return (
    <Page
      title={none ? 'No matches yet' : 'Your matches'}
      intro={none ? 'When you and someone else like each other, you can chat here.' : undefined}
      footer={none ? <Button label="Find people" onPress={() => router.replace('/discover')} /> : undefined}
      tabs={<Tabs current="/matches" />}
    >
      <Problem>{problem}</Problem>
      <View style={styles.list}>
        {matches?.map((match) => (
          <Pressable
            key={match.matchId}
            accessibilityRole="button"
            onPress={() => router.push(`/chat/${match.matchId}`)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.house}>
              <PhotoViewer files={match.photos.slice(0, 1)} name={match.name} height={82} />
            </View>
            <View style={styles.words}>
              <Text style={styles.name}>
                {match.name}, {match.age}
              </Text>
              <Text style={[styles.last, match.unread > 0 && styles.unread]} numberOfLines={2}>
                {match.lastMessage ?? 'Say hello!'}
              </Text>
            </View>
            {match.unread > 0 ? (
              <Text style={styles.count} accessibilityLabel={`${match.unread} unread`}>
                {match.unread}
              </Text>
            ) : null}
          </Pressable>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.outline },
  pressed: { backgroundColor: colors.soft },
  house: { width: 74, height: 82, borderRadius: 14, overflow: 'hidden' },
  words: { flex: 1 },
  name: { fontFamily: display, fontSize: 18, lineHeight: 25, fontWeight: '600', color: colors.text },
  last: { fontSize: 16, lineHeight: 22, color: colors.textMuted },
  unread: { color: colors.text, fontWeight: '600' },
  count: { minWidth: 28, borderRadius: 14, overflow: 'hidden', textAlign: 'center', fontSize: 15, lineHeight: 28, fontWeight: '700', color: colors.onPrimary, backgroundColor: colors.primary },
});
