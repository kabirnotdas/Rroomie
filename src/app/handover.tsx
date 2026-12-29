import { useRouter } from 'expo-router';

import { Button } from '../components/Button';
import { Page } from '../components/Page';

export default function HandoverScreen() {
  const router = useRouter();
  return (
    <Page
      title="Now it’s your friend’s turn"
      intro="Hand them this device. They answer the same questions, then you both see how well your lifestyles fit. The result shows some of each person’s answers. Your answers stay on this device, and closing Roomie clears them."
      footer={<Button label="I’m the friend, start" onPress={() => router.push('/quiz/friend/1')} />}
    />
  );
}
