import { useRouter } from 'expo-router';

import { Button } from '../components/Button';
import { Page } from '../components/Page';

export default function LoginScreen() {
  const router = useRouter();
  return (
    <Page
      title="Log in isn’t ready yet"
      intro="Roomie doesn’t have accounts yet. You can still try the lifestyle questions."
      footer={<Button label="Try the questions" onPress={() => router.replace('/quiz/you/1')} />}
    />
  );
}
