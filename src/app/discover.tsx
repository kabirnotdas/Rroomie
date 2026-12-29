import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { discover, messageOf, resetPasses, swipe, updateProfile } from '../backend/api';
import type { MyProfile, Person } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { InviteButton } from '../components/InviteButton';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Icon } from '../components/Icon';
import { PersonCard } from '../components/PersonCard';
import { Safety } from '../components/Safety';
import { Tabs } from '../components/Tabs';
import { PhotoViewer } from '../photos/PhotoViewer';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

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
  const [liked, setLiked] = useState(''); // who you just liked, to explain what happens next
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

  const decide = async (like: boolean) => {
    if (!person || busy) return;
    setBusy(true);
    setProblem('');
    Animated.timing(slide, { toValue: like ? width : -width, duration: 220, useNativeDriver: false }).start();
    try {
      const matchId = await swipe(person.id, like);
      if (matchId) setMatch({ id: matchId, person });
      setLiked(like && !matchId ? person.name : '');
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
      <ScrollView style={styles.match} contentContainerStyle={[styles.matchContent, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.matchTitle} accessibilityRole="header">
          It’s a match.
        </Text>
        <Text style={styles.matchText}>
          You and {match.person.name} want to live with each other. Say hello while it’s fresh.
        </Text>
        <View style={styles.faces}>
          <View style={styles.face}>
            <PhotoViewer files={profile.photos.slice(0, 1)} name="You" height={220} />
          </View>
          <View style={styles.face}>
            <PhotoViewer files={match.person.photos.slice(0, 1)} name={match.person.name} height={220} />
          </View>
        </View>
        <View style={styles.matchActions}>
          <Button label={`Chat with ${match.person.name}`} variant="onAccent" onPress={() => router.push(`/chat/${match.id}`)} />
          <Button label="Keep looking" variant="onAccentQuiet" onPress={() => setMatch(null)} />
        </View>
      </ScrollView>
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
  const likedNote = liked ? (
    <Text style={styles.liked} role="status">
      You liked {liked}. If they like you back, it’s a match and you can chat.
    </Text>
  ) : null;
  if (!person) {
    return (
      <Page
        title="You’ve seen everyone who fits"
        intro="Roomie is new in Bengaluru, so there aren’t many people yet. When someone who fits joins, you’ll see each other here. Inviting people helps the most."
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
      >
        {likedNote}
      </Page>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView key={person.id} style={styles.scroll} contentContainerStyle={styles.content}>
        <Animated.View
          {...drag.panHandlers}
          style={[
            { transform: [{ translateX: slide }, { rotate: slide.interpolate({ inputRange: [-400, 400], outputRange: ['-9deg', '9deg'] }) }] },
            Platform.OS === 'web' && ({ touchAction: 'pan-y', userSelect: 'none' } as object),
          ]}
        >
          <PersonCard person={person} photoHeight={Math.max(320, height - 58 - 88 - insets.bottom - (likedNote ? 72 : 0))} />
        </Animated.View>
        {profile.near_lat === null ? (
          <Text style={styles.link} accessibilityRole="link" onPress={() => router.push('/me')}>
            See how far away people are
          </Text>
        ) : null}
        <Safety key={person.id} id={person.id} name={person.name} onGone={showNext} />
      </ScrollView>
      <View style={styles.footer}>
        {likedNote}
        <Problem>{problem}</Problem>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pass"
            onPress={() => decide(false)}
            disabled={busy}
            style={({ pressed }) => [styles.round, styles.pass, pressed && styles.pressed]}
          >
            <Icon name="cross" size={28} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Like"
            onPress={() => decide(true)}
            disabled={busy}
            style={({ pressed }) => [styles.round, styles.like, pressed && styles.pressed]}
          >
            <Icon name="heart" size={30} color={colors.onAccent} filled />
          </Pressable>
        </View>
      </View>
      {tabs}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingBottom: 20 },
  link: { marginTop: 16, padding: 10, textAlign: 'center', fontSize: 15, lineHeight: 22, color: colors.textMuted, textDecorationLine: 'underline' },
  footer: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  liked: { paddingVertical: 10, fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.text },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 44 },
  round: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  pass: { backgroundColor: colors.soft },
  like: { backgroundColor: colors.accent },
  pressed: { transform: [{ scale: 0.92 }] },
  match: { flex: 1, backgroundColor: colors.accent },
  matchContent: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  matchTitle: { fontFamily: display, fontSize: 56, lineHeight: 58, fontWeight: '900', letterSpacing: -2, color: colors.onAccent },
  matchText: { marginTop: 12, fontSize: 19, lineHeight: 27, fontWeight: '500', color: colors.onAccent },
  faces: { flexDirection: 'row', gap: 10, marginTop: 32 },
  face: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  matchActions: { marginTop: 'auto', paddingTop: 32, gap: 4 },
});
