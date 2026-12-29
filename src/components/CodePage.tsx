import { useState } from 'react';

import { checkCode, messageOf, sendCode } from '../backend/api';
import { Button } from './Button';
import { Field, Problem } from './Field';
import { Page } from './Page';

type CodePageProps = { email: string; onDone: () => Promise<unknown>; onBack: () => void };

// Asks for the code we emailed, and logs the person in.
export function CodePage({ email, onDone, onBack }: CodePageProps) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setProblem('');
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(false);
  };
  const submit = () => {
    if (code.length < 6) return setProblem('Type the whole code from the email.');
    return run(async () => {
      await checkCode(email, code);
      await onDone();
    });
  };
  const again = () =>
    run(async () => {
      await sendCode(email);
      setNote('We sent a new code. The old one no longer works.');
    });

  return (
    <Page
      title="Check your email"
      intro={`We sent a code to ${email}. It can take a minute, and it may be in your spam folder.`}
      footer={
        <>
          <Problem>{problem}</Problem>
          <Button label={busy ? 'One moment…' : 'Continue'} onPress={submit} disabled={busy} />
          <Button label="Send a new code" variant="secondary" onPress={again} disabled={busy} />
          <Button label="Change my email" variant="secondary" onPress={onBack} disabled={busy} />
        </>
      }
    >
      <Field
        label="Code"
        hint={note || 'Never share this code. Roomie will never ask you for it in a message.'}
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={10}
        autoFocus
        onSubmitEditing={submit}
      />
    </Page>
  );
}
