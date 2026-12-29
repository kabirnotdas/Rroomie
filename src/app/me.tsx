import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { deleteAccount, getBlocked, logOut, messageOf, unblock, updateProfile } from '../backend/api';
import type { Details, MyProfile } from '../backend/api';
import { Button } from '../components/Button';
import { DetailsForm, detailsProblem } from '../components/DetailsForm';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Tabs } from '../components/Tabs';
import { ThemePicker } from '../components/ThemePicker';
import { homeType } from '../home/homeType';
import { House } from '../home/House';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';
import { display } from '../theme/fonts';

export default function MeScreen() {
  return <MembersOnly>{(profile) => <Me profile={profile} />}</MembersOnly>;
}

function Me({ profile }: { profile: MyProfile }) {
  const router = useRouter();
  const { refresh } = useSession();
  const [draft, setDraft] = useState<Details | null>(null);
  const [blocked, setBlocked] = useState<{ id: string; name: string }[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    getBlocked().then(setBlocked, () => {});
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    setProblem('');
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    }
  };
  const save = () => {
    const wrong = detailsProblem(draft!);
    if (wrong) return setProblem(wrong);
    return run(async () => {
      await updateProfile(profile.id, draft!);
      await refresh();
      setDraft(null);
    });
  };
  if (draft) {
    return (
      <Page
        title="Edit your details"
        footer={
          <>
            <Problem>{problem}</Problem>
            <Button label="Save" onPress={save} />
            <Button label="Cancel" variant="secondary" onPress={() => setDraft(null)} />
          </>
        }
      >
        <DetailsForm value={draft} onChange={setDraft} />
      </Page>
    );
  }

  const { name, occupation, bio, gender, open_to } = profile;
  return (
    <Page
      picture={
        <View style={styles.house}>
          <House profile={profile.home} />
        </View>
      }
      title={name}
      intro={`${occupation}. ${homeType(profile.home).name}.`}
      tabs={<Tabs current="/me" />}
    >
      {bio ? <Text style={styles.text}>{bio}</Text> : null}
      <Problem>{problem}</Problem>
      <View style={styles.actions}>
        <Button label="Change my home" onPress={() => router.push('/quiz/you/1')} />
        <Button label="Change my areas" variant="secondary" onPress={() => router.push('/quiz/you/2')} />
        <Button label="Edit my details" variant="secondary" onPress={() => setDraft({ name, occupation, bio, gender, open_to })} />
        <Button
          label={profile.is_active ? 'Pause my profile' : 'Start looking again'}
          variant="secondary"
          onPress={() => run(async () => { await updateProfile(profile.id, { is_active: !profile.is_active }); await refresh(); })}
        />
        <Button label="What others can see" variant="secondary" onPress={() => router.push('/privacy')} />
        <Button label="Log out" variant="secondary" onPress={() => run(logOut)} />
      </View>
      {Platform.OS === 'web' ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            Appearance
          </Text>
          <ThemePicker />
        </>
      ) : null}
      {blocked.length > 0 ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            People you’ve blocked
          </Text>
          {blocked.map((person) => (
            <View key={person.id} style={styles.blocked}>
              <Text style={[styles.text, styles.blockedName]}>{person.name}</Text>
              <Button
                label="Unblock"
                variant="secondary"
                onPress={() => run(async () => { await unblock(person.id); setBlocked(blocked.filter((b) => b.id !== person.id)); })}
              />
            </View>
          ))}
        </>
      ) : null}
      <Text style={styles.heading} accessibilityRole="header">
        Delete account
      </Text>
      <Text style={styles.text}>
        This removes your profile, matches and messages straight away. It can’t be undone.
      </Text>
      <View style={styles.actions}>
        {deleting ? (
          <>
            <Button label="Yes, delete everything" onPress={() => run(deleteAccount)} />
            <Button label="Keep my account" variant="secondary" onPress={() => setDeleting(false)} />
          </>
        ) : (
          <Button label="Delete my account" variant="secondary" onPress={() => setDeleting(true)} />
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  house: { height: 250 },
  text: { marginTop: 8, fontSize: 16, lineHeight: 23, color: colors.text },
  heading: { fontFamily: display, marginTop: 34, fontSize: 18, lineHeight: 25, fontWeight: '600', color: colors.text },
  actions: { marginTop: 18, gap: 10 },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  blockedName: { flex: 1, marginTop: 0 },
});
