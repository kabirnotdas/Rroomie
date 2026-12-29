import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { discover, messageOf, resetPasses, swipe, updateProfile } from '../backend/api';
import type { MyProfile, Person } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { InviteButton } from '../components/InviteButton';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { homeOf, PersonCard } from '../components/PersonCard';
import { Safety } from '../components/Safety';
import { Tabs } from '../components/Tabs';
import { House } from '../home/House';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';

export default function DiscoverScreen() {
  return <MembersOnly needsPhotos>{(profile) => <Discover profile={profile} />}</MembersOnly>;
}

function Discover({ profile }: { profile: MyProfile }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { refresh } = useSession();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [match, setMatch] = useState<{ id: string; person: Person } | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [slide] = useState(() => new Animated.Value(0));

  const load = useCallback(async () => {
    setProblem('');
    try {
      setPeople(await discover());
    } catch (error) {
      setProblem(messageOf(error));
    }
  }, []);
  useEffect(() => {
    if (profile.is_active) load();
  }, [load, profile.is_active]);

  const person = people?.[0];
  const showNext = () => {
    slide.setValue(0);
    const rest = people!.slice(1);
    if (rest.length > 0) return setPeople(rest);
    setPeople(null);
    load();
  };
  const settle = () => Animated.spring(slide, { toValue: 0, useNativeDriver: false }).start();

  const decide = async (liked: boolean) => {
    if (!person || busy) return;
    setBusy(true);
    setProblem('');
    Animated.timing(slide, { toValue: liked ? width : -width, duration: 220, useNativeDriver: false }).start();
    try {
      const matchId = await swipe(person.id, liked);
      if (matchId) setMatch({ id: matchId, person });
      showNext();
    } catch (error) {
      setProblem(messageOf(error));
      settle();
    }
    setBusy(false);
  };

  // Sideways drags like or pass. Up and down still scrolls the card.
  const latest = useRef({ decide, settle });
  latest.current = { decide, settle };
  const [drag] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 14 && Math.abs(dx) > 2 * Math.abs(dy),
      onPanResponderMove: (_, { dx }) => slide.setValue(dx),
      onPanResponderRelease: (_, { dx }) =>
        Math.abs(dx) > 110 ? latest.current.decide(dx > 0) : latest.current.settle(),
      onPanResponderTerminate: () => latest.current.settle(),
    }),
  );
  const tabs = <Tabs current="/discover" />;

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    }
  };

  if (match) {
    return (
      <Page
        picture={
          <View style={styles.houses}>
            <View style={styles.house}>
              <House profile={profile.home} />
            </View>
            <View style={styles.house}>
              <House profile={homeOf(match.person)} />
            </View>
          </View>
        }
        title="It’s a Roomie match!"
        intro={`You and ${match.person.name} liked each other’s homes. Say hello and see if you’re a good fit.`}
        footer={
          <>
            <Button label={`Chat with ${match.person.name}`} onPress={() => router.push(`/chat/${match.id}`)} />
            <Button label="Keep looking" variant="secondary" onPress={() => setMatch(null)} />
          </>
        }
      />
    );
  }
  if (!profile.is_active) {
    return (
      <Page
        title="Your profile is paused"
        intro="Nobody new can see you, and you can’t see new people. Your matches and chats still work."
        footer={
          <>
            <Problem>{problem}</Problem>
            <Button
              label="Start looking again"
              onPress={() => run(async () => { await updateProfile(profile.id, { is_active: true }); await refresh(); })}
            />
          </>
        }
        tabs={tabs}
      />
    );
  }
  if (!people) {
    return (
      <Page
        title={problem ? 'We couldn’t load people' : 'Knocking on doors…'}
        intro={problem || undefined}
        footer={problem ? <Button label="Try again" onPress={load} /> : undefined}
        tabs={tabs}
      />
    );
  }
  if (!person) {
    return (
      <Page
        picture={
          <View style={styles.smallHouse}>
            <House profile={profile.home} />
          </View>
        }
        title="No new people for you yet"
        intro="Roomie is new in Bengaluru. Your home is saved, so when someone who fits joins, you’ll see each other. Look in again in a day or two. Inviting people or adding areas helps the most."
        footer={
          <>
            <Problem>{problem}</Problem>
            <InviteButton />
            <Button label="Add more areas" variant="secondary" onPress={() => router.push('/quiz/you/2')} />
            <Button
              label="See people I passed"
              variant="secondary"
              onPress={() => run(async () => { await resetPasses(); setPeople(null); await load(); })}
            />
          </>
        }
        tabs={tabs}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView key={person.id} style={styles.scroll} contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}>
        <Animated.View
          {...drag.panHandlers}
          style={[
            { transform: [{ translateX: slide }, { rotate: slide.interpolate({ inputRange: [-400, 400], outputRange: ['-9deg', '9deg'] }) }] },
            Platform.OS === 'web' && ({ touchAction: 'pan-y', userSelect: 'none' } as object),
          ]}
        >
          <PersonCard person={person} photoHeight={Math.min(420, height * 0.48)} />
        </Animated.View>
        {profile.near_lat === null ? (
          <Text style={styles.link} accessibilityRole="link" onPress={() => router.push('/me')}>
            See how far away people are (in My profile)
          </Text>
        ) : null}
        <Safety key={person.id} id={person.id} name={person.name} onGone={showNext} />
      </ScrollView>
      <View style={styles.footer}>
        <Problem>{problem}</Problem>
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Pass" variant="secondary" onPress={() => decide(false)} disabled={busy} />
          </View>
          <View style={styles.action}>
            <Button label="Like" onPress={() => decide(true)} disabled={busy} />
          </View>
        </View>
      </View>
      {tabs}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 14, paddingBottom: 20 },
  link: { marginTop: 16, paddingVertical: 10, textAlign: 'center', fontSize: 15, lineHeight: 22, fontWeight: '600', color: colors.primary, textDecorationLine: 'underline' },
  footer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10, gap: 8 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
  houses: { flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center' },
  house: { flex: 1, height: 260, minWidth: 0 },
  smallHouse: { height: 170 },
});
