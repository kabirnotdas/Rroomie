import { useRouter } from 'expo-router';

import { Button } from '../components/Button';
import { Page } from '../components/Page';

export default function LoginScreen() {
  const router = useRouter();
  return (
    <Page
      title="Log in isn’t ready yet"
      intro="Roomie doesn’t have accounts yet. You can still build your home and compare it with a friend."
      footer={<Button label="Build my home" onPress={() => router.replace('/quiz/you/1')} />}
    />
  );
}
