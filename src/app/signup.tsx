import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { createProfile, messageOf, sendCode, signUp } from '../backend/api';
import { canEmail } from '../backend/config';
import { Button } from '../components/Button';
import { CodePage } from '../components/CodePage';
import { emptyDetails, GenderFields, MoreFields } from '../components/DetailsForm';
import { Field, Problem } from '../components/Field';
import { Page } from '../components/Page';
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
  const [number, setNumber] = useState(0);
  const [showWrong, setShowWrong] = useState(false);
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
  const birth_date = readDate(birthday);
  const change = (part: Partial<typeof details>) => setDetails({ ...details, ...part });

  // One question at a time. "wrong" says what's missing before moving on.
  const pages: { title: string; intro?: string; wrong: string | false; canSkip?: boolean; field: ReactNode }[] = [
    {
      title: 'What’s your first name?',
      wrong: details.name.trim().length < 2 && 'Add your first name.',
      field: <Field label="First name" hideLabel value={details.name} onChangeText={(name) => change({ name })} maxLength={40} autoComplete="given-name" autoFocus onSubmitEditing={() => next()} />,
    },
    {
      title: 'When’s your birthday?',
      intro: 'You need to be 18 or older. People see your age, not the date.',
      wrong:
        (!birth_date && 'Write it as day/month/year, like 2/4/1998.') ||
        (!isAdult(birth_date!) && 'You need to be 18 or older to use Roomie.'),
      field: <Field label="Date of birth" hideLabel placeholder="Day/month/year" value={birthday} onChangeText={setBirthday} maxLength={10} autoComplete="birthdate-full" autoFocus onSubmitEditing={() => next()} />,
    },
    {
      title: 'What do you do?',
      wrong: details.occupation.trim().length < 2 && 'Add what you do for work.',
      field: <Field label="Your work" hideLabel placeholder="Software engineer, nurse, designer…" value={details.occupation} onChangeText={(occupation) => change({ occupation })} maxLength={60} autoFocus onSubmitEditing={() => next()} />,
    },
    {
      title: 'Show your face',
      wrong: photosProblem(photos),
      field: <PhotoPicker photos={photos} onChange={setPhotos} />,
    },
    {
      title: 'Tell us more about yourself',
      intro: 'You can skip this, but it gives people something to say to you.',
      wrong: '',
      canSkip: !details.bio && !details.hometown && details.interests.length === 0,
      field: <MoreFields value={details} onChange={setDetails} />,
    },
    {
      title: 'Who would you live with?',
      wrong: details.open_to.length === 0 && 'Choose who you’re comfortable living with.',
      field: <GenderFields value={details} onChange={setDetails} />,
    },
    ...(needsAccount
      ? [
          {
            title: 'What’s your email?',
            intro: canEmail ? 'We’ll send a code to log you in. Nobody else sees your email.' : 'You’ll use it to log in. Nobody else sees it.',
            wrong:
              (!/^\S+@\S+\.\S+$/.test(email.trim()) && 'Check your email address.') ||
              (!canEmail && password.length < 8 && 'Use at least 8 characters for your password.'),
            field: (
              <>
                <Field label="Email" hideLabel={canEmail} value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoComplete="email" autoFocus onSubmitEditing={() => next()} />
                {canEmail ? null : (
                  <Field label="Password" hint="At least 8 characters. We can’t reset it yet, so save it somewhere." value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" onSubmitEditing={() => next()} />
                )}
              </>
            ),
          },
        ]
      : []),
  ];
  const page = pages[Math.min(number, pages.length - 1)];
  const isLast = number >= pages.length - 1;

  const next = () => {
    setProblem('');
    setShowWrong(Boolean(page.wrong));
    if (page.wrong) return;
    if (isLast) submit();
    else setNumber(number + 1);
  };
  const submit = async () => {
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
    await createProfile({ ...details, birth_date: birth_date!, home, photos: uploaded });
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
      key={page.title}
      title={page.title}
      intro={page.intro}
      picture={
        <View style={styles.progress}>
          <View style={[styles.progressDone, { width: `${(100 * (number + 1)) / pages.length}%` }]} />
        </View>
      }
      footer={
        <>
          <Problem>{(showWrong && page.wrong) || problem}</Problem>
          {isLast ? (
            <Text style={styles.note}>
              People who could match you will see your profile.{' '}
              <Text style={styles.link} accessibilityRole="link" onPress={() => router.push('/privacy')}>
                What they see
              </Text>
            </Text>
          ) : null}
          <Button label={busy ? 'Saving…' : isLast ? 'Find flatmates' : page.canSkip ? 'Skip' : 'Next'} onPress={next} disabled={busy} />
          {number > 0 ? (
            <Button label="Previous question" variant="secondary" onPress={() => { setProblem(''); setShowWrong(false); setNumber(number - 1); }} disabled={busy} />
          ) : null}
        </>
      }
    >
      {page.field}
    </Page>
  );
}

const styles = StyleSheet.create({
  progress: { height: 5, backgroundColor: colors.soft },
  progressDone: { height: 5, backgroundColor: colors.accent },
  note: { marginBottom: 8, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  link: { fontWeight: '600', color: colors.text, textDecorationLine: 'underline' },
});
