import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { canEmail } from '../backend/config';
import { deleteAccount, getBlocked, getCheckStatus, logOut, messageOf, unblock, updateProfile } from '../backend/api';
import type { CheckStatus, Details, MyProfile } from '../backend/api';
import { Button } from '../components/Button';
import { DetailsForm, detailsProblem } from '../components/DetailsForm';
import { Problem } from '../components/Field';
import { Location } from '../components/Location';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { Row, Rows, SwitchRow } from '../components/Rows';
import { Tabs } from '../components/Tabs';
import { ThemePicker } from '../components/ThemePicker';
import { homeType } from '../home/homeType';
import { PhotoViewer } from '../photos/PhotoViewer';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';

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
  const selfie = check && profile.photos.length >= 2 ? check.status : null;
  return (
    <Page title={name} intro={occupation} tabs={<Tabs current="/me" />}>
      <View style={styles.photo}>
        <PhotoViewer files={profile.photos} name={name} height={380} />
      </View>
      <Problem>{problem}</Problem>
      {check?.isTeam ? (
        <Rows title="Roomie team">
          <Row label="Check selfies" count={check.toReview} onPress={() => router.push('/review')} />
          <Row label="Reports" count={check.reports} onPress={() => router.push('/reports')} />
        </Rows>
      ) : null}
      <Rows title="Your profile">
        {selfie === 'checked' ? <Row label="Photos checked" note="Your selfie matched your photos" disabled onPress={() => {}} /> : null}
        {selfie === 'waiting' ? <Row label="Selfie sent" note="We’re checking it" disabled onPress={() => {}} /> : null}
        {selfie === 'none' || selfie === 'declined' ? (
          <Row
            label="Prove it’s you with a selfie"
            note={selfie === 'declined' ? 'The last one didn’t match. Try again' : 'Get “Photos checked” on your profile'}
            onPress={() => router.push('/selfie')}
          />
        ) : null}
        <Row label="Photos" onPress={() => router.push('/photos')} />
        <Row label="About you" note={bio ? undefined : 'Add a few lines so people know you'} onPress={() => setDraft({ name, occupation, bio, interests, hometown, gender, open_to })} />
        <Row label="How you live" note={homeType(profile.home).name} onPress={() => router.push('/quiz/you/1')} />
        <Row label="Areas" note={(profile.home.picks.areas ?? []).join(', ')} onPress={() => router.push('/quiz/you/2')} />
      </Rows>
      <Rows title="Settings">
        <SwitchRow
          label="Show me to new people"
          note={profile.is_active ? undefined : 'You’re paused. Your chats still work'}
          on={profile.is_active}
          onChange={(on) => run(async () => { await updateProfile(profile.id, { is_active: on }); await refresh(); })}
        />
        <Location profile={profile} />
        {canEmail ? (
          <SwitchRow
            label="Email alerts"
            note="New people who fit, matches and unread messages"
            on={profile.email_alerts}
            onChange={(on) => run(async () => { await updateProfile(profile.id, { email_alerts: on }); await refresh(); })}
          />
        ) : null}
      </Rows>
      {Platform.OS === 'web' ? (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            Appearance
          </Text>
          <ThemePicker />
        </>
      ) : null}
      {blocked.length > 0 ? (
        <Rows title="People you’ve blocked. Tap to unblock">
          {blocked.map((person) => (
            <Row
              key={person.id}
              label={person.name}
              note="Unblock"
              onPress={() => run(async () => { await unblock(person.id); setBlocked(blocked.filter((b) => b.id !== person.id)); })}
            />
          ))}
        </Rows>
      ) : null}
      <Rows title="Account">
        <Row label="Privacy" note="What others can see, and what we keep" onPress={() => router.push('/privacy')} />
        <Row label="Log out" onPress={() => run(logOut)} />
        <Row label="Delete my account" danger onPress={() => setDeleting(!deleting)} />
      </Rows>
      {deleting ? (
        <View style={styles.actions}>
          <Text style={styles.text}>
            This removes your profile, photos, matches and messages straight away. It can’t be undone.
          </Text>
          <Button label="Yes, delete everything" onPress={() => run(deleteAccount)} />
          <Button label="Keep my account" variant="secondary" onPress={() => setDeleting(false)} />
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  photo: { marginTop: 18, borderRadius: 12, overflow: 'hidden' },
  text: { marginBottom: 8, fontSize: 16, lineHeight: 23, color: colors.text },
  heading: { marginTop: 32, fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.textMuted },
  actions: { marginTop: 16, gap: 4 },
});
