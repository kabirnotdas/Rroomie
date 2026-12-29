import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMatches, getMessages, messageOf, sendMessage, unmatch } from '../../backend/api';
import type { Match, Message } from '../../backend/api';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Choices';
import { Problem } from '../../components/Field';
import { MembersOnly } from '../../components/MembersOnly';
import { PersonCard, topicOf } from '../../components/PersonCard';
import { Safety } from '../../components/Safety';
import { colors } from '../../theme/colors';
import { display } from '../../theme/fonts';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MembersOnly>{() => <Chat id={id} />}</MembersOnly>;
}

function Chat({ id }: { id: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [match, setMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const load = useCallback(async () => {
    try {
      setMessages(await getMessages(id));
      setProblem('');
    } catch (error) {
      setProblem(messageOf(error));
    }
  }, [id]);
  useEffect(() => {
    getMatches().then(
      (all) => setMatch(all.find((one) => one.matchId === id) ?? null),
      (error) => setProblem(messageOf(error)),
    );
    load();
    // Checks for new messages every few seconds while the chat is open.
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [id, load]);
  const newest = messages.at(-1)?.id;
  useEffect(() => scroll.current?.scrollToEnd({ animated: false }), [newest]);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await sendMessage(id, body);
      setDraft('');
      await load();
    } catch (error) {
      setProblem(messageOf(error)); // the draft stays, so nothing is lost
    }
    setSending(false);
  };
  const leave = async () => {
    try {
      await unmatch(id);
      router.replace('/matches');
    } catch (error) {
      setProblem(messageOf(error));
    }
  };

  const starters = [
    ...(match?.different ?? []).slice(0, 2).map((topic) => `How do you like to handle ${topicOf(topic).toLowerCase()}?`),
    'When could we meet and see some flats?',
  ];

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'android' ? 'height' : undefined}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.replace('/matches')} style={styles.back}>
          <Text style={styles.arrow}>←</Text>
        </Pressable>
        <Text style={styles.name} accessibilityRole="header" numberOfLines={1}>
          {match?.name ?? 'Chat'}
        </Text>
        {match ? (
          <Pressable accessibilityRole="button" onPress={() => setShowProfile(!showProfile)} style={styles.view}>
            <Text style={styles.viewText}>{showProfile ? 'Back to chat' : 'View profile'}</Text>
          </Pressable>
        ) : null}
      </View>

      {showProfile && match ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <PersonCard person={match} houseHeight={240} />
          <View style={styles.leave}>
            {leaving ? (
              <>
                <Text style={styles.tip}>This ends the chat for both of you, and you won’t see each other again.</Text>
                <Button label="Yes, unmatch" onPress={leave} />
                <Button label="Keep chatting" variant="secondary" onPress={() => setLeaving(false)} />
              </>
            ) : (
              <Button label="Unmatch" variant="secondary" onPress={() => setLeaving(true)} />
            )}
          </View>
          <Safety id={match.id} name={match.name} onGone={() => router.replace('/matches')} />
        </ScrollView>
      ) : (
        <>
          <ScrollView ref={scroll} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.tip}>
              Stay safe: meet in a public place first, see the flat yourself, and never pay a deposit before
              you’ve checked it.
            </Text>
            {messages.map((message) => (
              <Text key={message.id} style={[styles.bubble, message.mine ? styles.mine : styles.theirs]}>
                {message.body}
              </Text>
            ))}
            {match && messages.length === 0 ? (
              <View style={styles.starters}>
                <Text style={styles.startTitle}>Not sure how to start?</Text>
                {starters.map((text) => (
                  <Chip key={text} label={text} role="radio" selected={draft === text} onPress={() => setDraft(text)} />
                ))}
              </View>
            ) : null}
          </ScrollView>
          <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
            <Problem>{problem}</Problem>
            <View style={styles.compose}>
              <TextInput
                accessibilityLabel="Message"
                placeholder="Write a message"
                placeholderTextColor={colors.textMuted}
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={send}
                submitBehavior="submit"
                maxLength={1000}
                style={styles.input}
              />
              <Button label="Send" onPress={send} disabled={sending || !draft.trim()} />
            </View>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderColor: colors.outline, backgroundColor: colors.card },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 22, lineHeight: 28, color: colors.primary },
  name: { flex: 1, fontFamily: display, fontSize: 19, lineHeight: 26, fontWeight: '700', color: colors.text },
  view: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  viewText: { fontSize: 15, fontWeight: '600', color: colors.text, textDecorationLine: 'underline' },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 16, gap: 8 },
  tip: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 10, paddingBottom: 8 },
  bubble: { maxWidth: '82%', borderRadius: 20, overflow: 'hidden', paddingHorizontal: 15, paddingVertical: 10, fontSize: 17, lineHeight: 24 },
  mine: { alignSelf: 'flex-end', color: colors.onPrimary, backgroundColor: colors.primary, borderBottomRightRadius: 5 },
  theirs: { alignSelf: 'flex-start', color: colors.text, backgroundColor: colors.soft, borderBottomLeftRadius: 5 },
  starters: { marginTop: 12, gap: 8, alignItems: 'flex-start' },
  startTitle: { fontFamily: display, fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.text },
  leave: { marginTop: 12, gap: 10 },
  bottom: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 14, paddingTop: 8, gap: 6 },
  compose: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 27, borderWidth: 1, borderColor: colors.outline, backgroundColor: colors.card, paddingHorizontal: 18, fontSize: 17, color: colors.text },
});
