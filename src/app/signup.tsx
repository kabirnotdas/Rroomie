import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { createProfile, messageOf, sendCode, signUp } from '../backend/api';
import { canEmail } from '../backend/config';
import { Button } from '../components/Button';
import { CodePage } from '../components/CodePage';
import { DetailsForm, detailsProblem, emptyDetails } from '../components/DetailsForm';
import { Field, Problem } from '../components/Field';
import { Page } from '../components/Page';
import { homeType } from '../home/homeType';
import { House } from '../home/House';
import { PhotoPicker } from '../photos/PhotoPicker';
import { photosProblem, uploadPhotos } from '../photos/photos';
import type { Photo } from '../photos/photos';
import { firstUnanswered } from '../matching/questionnaire.ts';
import { useProfiles } from '../state/ProfilesContext';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';

// Reads "2/4/1998" as 1998-04-02. Returns null if it isn't a real date.
function readDate(text: string): string | null {
  const [, day, month, year] = /^\s*(\d{1,2})\D(\d{1,2})\D(\d{4})\s*$/.exec(text) ?? [];
  if (!year) return null;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? null : iso;
}
function isAdult(iso: string) {
  const now = new Date();
  const cutoff = new Date(Date.UTC(now.getFullYear() - 18, now.getMonth(), now.getDate()));
  return iso <= cutoff.toISOString().slice(0, 10);
}

export default function SignupScreen() {
  const router = useRouter();
  const { status, refresh } = useSession();
  const { profiles } = useProfiles();
  const home = profiles.you;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [birthday, setBirthday] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [details, setDetails] = useState(emptyDetails);
  const [codeSent, setCodeSent] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'ready') return <Redirect href="/discover" />;
  if (status === 'loading') return <Page title="Opening the door…" />;
  if (firstUnanswered(home) >= 0) {
    return (
      <Page
        title="Build your home first"
        intro="Your home is your profile. It’s how Roomie finds people who live like you."
        footer={<Button label="Build my home" onPress={() => router.replace('/quiz/you/1')} />}
      />
    );
  }

  const needsAccount = status !== 'needsProfile';
  const submit = async () => {
    const birth_date = readDate(birthday);
    const wrong =
      detailsProblem(details) ||
      photosProblem(photos) ||
      (!birth_date && 'Write your date of birth as day/month/year, like 2/4/1998.') ||
      (!isAdult(birth_date!) && 'You need to be 18 or older to use Roomie.') ||
      (needsAccount && !/^\S+@\S+\.\S+$/.test(email.trim()) && 'Check your email address.') ||
      (needsAccount && !canEmail && password.length < 8 && 'Use at least 8 characters for your password.') ||
      '';
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    try {
      if (needsAccount && canEmail) {
        await sendCode(email.trim());
        setCodeSent(true);
        return setBusy(false);
      }
      if (needsAccount) await signUp(email.trim(), password);
      await save();
    } catch (error) {
      setProblem(messageOf(error));
      await refresh(); // if only the profile failed, the account exists and isn't asked for again
    }
    setBusy(false);
  };
  const save = async () => {
    const uploaded = await uploadPhotos(photos, setPhotos);
    await createProfile({ ...details, birth_date: readDate(birthday)!, home, photos: uploaded });
    await refresh();
  };
  const afterCode = async () => {
    setCodeSent(false);
    if (await refresh()) return; // this email already has a profile, so just log in
    setBusy(true);
    await save().catch((error) => setProblem(messageOf(error)));
    setBusy(false);
  };

  if (codeSent) return <CodePage email={email.trim()} onDone={afterCode} onBack={() => setCodeSent(false)} />;

  return (
    <Page
      picture={
        <View style={styles.house}>
          <House profile={home} />
        </View>
      }
      title={homeType(home).name}
      intro="Your home is ready. Add a few details to meet people whose homes match."
      footer={
        <>
          <Problem>{problem}</Problem>
          <Button label={busy ? 'Saving…' : 'Find flatmates'} onPress={submit} disabled={busy} />
        </>
      }
    >
      <DetailsForm value={details} onChange={setDetails} />
      <PhotoPicker photos={photos} onChange={setPhotos} />
      <Field label="Date of birth" hint="Roomie is for adults. People see your age, not your birthday." placeholder="Day/month/year" value={birthday} onChangeText={setBirthday} maxLength={10} inputMode="text" autoComplete="birthdate-full" />
      {needsAccount ? (
        <>
          <Field label="Email" hint={canEmail ? 'We’ll send a code here to log you in, and alerts you can turn off. Nobody else sees it.' : 'Only for logging in. Nobody else sees it.'} value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoComplete="email" />
          {canEmail ? null : <Field label="Password" hint="At least 8 characters." value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" onSubmitEditing={submit} />}
        </>
      ) : null}
      <Text style={styles.note}>
        By joining, you agree that people who match your area and preferences can see your profile.{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => router.push('/privacy')}>
          What others can see
        </Text>
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  house: { height: 220 },
  note: { marginTop: 22, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  link: { fontWeight: '600', color: colors.primary, textDecorationLine: 'underline' },
});
