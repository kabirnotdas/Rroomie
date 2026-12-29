import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { canEmail } from '../backend/config';
import { deleteAccount, getBlocked, getCheckStatus, logOut, messageOf, unblock, updateProfile } from '../backend/api';
import type { CheckStatus, Details, MyProfile } from '../backend/api';
import { Button } from '../components/Button';
import { Chip } from '../components/Choices';
import { DetailsForm, detailsProblem } from '../components/DetailsForm';
import { Problem } from '../components/Field';
import { Location } from '../components/Location';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Tabs } from '../components/Tabs';
import { ThemePicker } from '../components/ThemePicker';
import { homeType } from '../home/homeType';
import { House } from '../home/House';
import { PhotoViewer } from '../photos/PhotoViewer';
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
  const [check, setCheck] = useState<CheckStatus | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    getBlocked().then(setBlocked, () => {});
    getCheckStatus().then(setCheck, () => {});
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

  const { name, occupation, bio, interests, hometown, gender, open_to } = profile;
  return (
    <Page
      picture={
        <View style={styles.house}>
          {profile.photos.length > 0 ? (
            <PhotoViewer files={profile.photos} name={name} height={300} />
          ) : (
            <House profile={profile.home} />
          )}
        </View>
      }
      title={name}
      intro={`${occupation}. ${homeType(profile.home).name}.`}
      tabs={<Tabs current="/me" />}
    >
      {bio ? <Text style={styles.text}>{bio}</Text> : null}
      <Problem>{problem}</Problem>
      {check?.status === 'checked' ? <Text style={styles.checked}>✓ Your photos are checked</Text> : null}
      <View style={styles.actions}>
        {check?.isTeam ? (
          <Button label={`Check selfies (${check.toReview} waiting)`} onPress={() => router.push('/review')} />
        ) : null}
        {check && check.status !== 'checked' && profile.photos.length >= 2 ? (
          <Button
            label={{ none: 'Prove it’s you with a selfie', waiting: 'Selfie sent. We’re checking it', declined: 'Selfie didn’t match. Try again' }[check.status]}
            disabled={check.status === 'waiting'}
            onPress={() => router.push('/selfie')}
          />
        ) : null}
        <Button label="Change my photos" variant="secondary" onPress={() => router.push('/photos')} />
        <Button label="Change my home" variant="secondary" onPress={() => router.push('/quiz/you/1')} />
        <Button label="Change my areas" variant="secondary" onPress={() => router.push('/quiz/you/2')} />
        <Button label="Edit my details" variant="secondary" onPress={() => setDraft({ name, occupation, bio, interests, hometown, gender, open_to })} />
        <Button
          label={profile.is_active ? 'Pause my profile' : 'Start looking again'}
          variant="secondary"
          onPress={() => run(async () => { await updateProfile(profile.id, { is_active: !profile.is_active }); await refresh(); })}
        />
        <Button label="What others can see" variant="secondary" onPress={() => router.push('/privacy')} />
        <Button label="Log out" variant="secondary" onPress={() => run(logOut)} />
      </View>
      <Text style={styles.heading} accessibilityRole="header">
        Distance
      </Text>
      <Location profile={profile} />
      {canEmail ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            Email alerts
          </Text>
          <Text style={styles.text}>
            We can email you about new people who fit, matches and unread messages. Login codes always arrive.
          </Text>
          <View style={styles.chips} role="radiogroup" aria-label="Email alerts">
            {[true, false].map((on) => (
              <Chip
                key={String(on)}
                label={on ? 'On' : 'Off'}
                role="radio"
                selected={profile.email_alerts === on}
                onPress={() => run(async () => { await updateProfile(profile.id, { email_alerts: on }); await refresh(); })}
              />
            ))}
          </View>
        </>
      ) : null}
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
  house: { height: 300, width: '100%', maxWidth: 600, alignSelf: 'center' },
  checked: { marginTop: 8, fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.primary },
  text: { marginTop: 8, fontSize: 16, lineHeight: 23, color: colors.text },
  heading: { fontFamily: display, marginTop: 34, fontSize: 18, lineHeight: 25, fontWeight: '600', color: colors.text },
  chips: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actions: { marginTop: 18, gap: 10 },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  blockedName: { flex: 1, marginTop: 0 },
});
