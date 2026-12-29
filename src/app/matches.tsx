import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getLikes, getMatches, messageOf } from '../backend/api';
import type { Match, Person } from '../backend/api';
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

function Face({ person, size }: { person: Person; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <PhotoViewer files={person.photos.slice(0, 1)} name={person.name} height={size} />
    </View>
  );
}

function Matches() {
  const router = useRouter();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [likes, setLikes] = useState<Person[]>([]);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [latest, sent] = await Promise.all([getMatches(), getLikes()]);
        if (!active) return;
        setMatches(latest);
        setLikes(sent);
        setProblem('');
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
  const fresh = matches?.filter((match) => !match.lastMessage) ?? [];
  const chats = matches?.filter((match) => match.lastMessage) ?? [];
  return (
    <Page
      title={none ? 'No matches yet' : 'Chats'}
      intro={none ? 'You can chat once you and someone else have both liked each other.' : undefined}
      footer={none ? <Button label="Find people" onPress={() => router.replace('/discover')} /> : undefined}
      tabs={<Tabs current="/matches" />}
    >
      <Problem>{problem}</Problem>
      {fresh.length > 0 ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            New matches
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fresh}>
            {fresh.map((match) => (
              <Pressable
                key={match.matchId}
                accessibilityRole="button"
                accessibilityLabel={`Say hello to ${match.name}`}
                onPress={() => router.push(`/chat/${match.matchId}`)}
                style={styles.freshOne}
              >
                <View style={styles.ring}>
                  <Face person={match} size={78} />
                </View>
                <Text style={styles.freshName} numberOfLines={1}>
                  {match.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}
      {chats.map((match) => (
        <Pressable
          key={match.matchId}
          accessibilityRole="button"
          onPress={() => router.push(`/chat/${match.matchId}`)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Face person={match} size={62} />
          <View style={styles.words}>
            <Text style={styles.name}>{match.name}</Text>
            <Text style={[styles.last, match.unread > 0 && styles.unread]} numberOfLines={1}>
              {match.lastMessage}
            </Text>
          </View>
          {match.unread > 0 ? (
            <Text style={styles.count} accessibilityLabel={`${match.unread} unread`}>
              {match.unread}
            </Text>
          ) : null}
        </Pressable>
      ))}
      {likes.length > 0 ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            Waiting for them to like you back
          </Text>
          {likes.map((person) => (
            <View key={person.id} style={styles.row}>
              <Face person={person} size={48} />
              <Text style={styles.waiting}>
                {person.name}, {person.age}
              </Text>
            </View>
          ))}
        </>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 26, marginBottom: 6, fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.textMuted },
  fresh: { gap: 14, paddingVertical: 6 },
  freshOne: { width: 88, alignItems: 'center', gap: 5 },
  ring: { borderRadius: 44, padding: 2, borderWidth: 3, borderColor: colors.accent },
  freshName: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  pressed: { opacity: 0.6 },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: display, fontSize: 18, lineHeight: 25, fontWeight: '700', color: colors.text },
  last: { fontSize: 16, lineHeight: 22, color: colors.textMuted },
  unread: { color: colors.text, fontWeight: '600' },
  waiting: { flex: 1, fontSize: 17, lineHeight: 24, color: colors.text },
  count: { minWidth: 26, borderRadius: 13, overflow: 'hidden', textAlign: 'center', fontSize: 14, lineHeight: 26, fontWeight: '700', color: colors.onAccent, backgroundColor: colors.accent },
});
