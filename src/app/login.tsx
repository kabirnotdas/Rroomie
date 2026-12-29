import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';

import { logIn, messageOf } from '../backend/api';
import { isLive } from '../backend/config';
import { Button } from '../components/Button';
import { Field, Problem } from '../components/Field';
import { Page } from '../components/Page';
import { useSession } from '../state/SessionContext';

export default function LoginScreen() {
  const router = useRouter();
  const { status, refresh } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'ready') return <Redirect href="/discover" />;
  if (status === 'needsProfile') return <Redirect href="/signup" />;
  if (!isLive) {
    return (
      <Page
        title="Log in isn’t ready yet"
        intro="Accounts are coming soon. You can still build your home and compare it with a friend."
        footer={<Button label="Build my home" onPress={() => router.replace('/quiz/you/1')} />}
      />
    );
  }

  const submit = async () => {
    setBusy(true);
    setProblem('');
    try {
      await logIn(email.trim(), password);
      await refresh();
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(false);
  };
  return (
    <Page
      title="Welcome back"
      footer={
        <>
          <Problem>{problem}</Problem>
          <Button label={busy ? 'Logging in…' : 'Log In'} onPress={submit} disabled={busy} />
          <Button label="I’m new here" variant="secondary" onPress={() => router.replace('/quiz/you/1')} />
        </>
      }
    >
      <Field label="Email" value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
    </Page>
  );
}
