import { useState } from 'react';
import { Platform, Share } from 'react-native';

import { Button } from './Button';

const link = 'https://kabirnotdas.github.io/Rroomie/';
const message =
  'Looking for a flatmate in Bengaluru? Roomie matches people by how they live. Join and see who fits (18+):';

// Opens the phone's share sheet. Computers without one get the link copied instead.
export function InviteButton() {
  const [label, setLabel] = useState('Invite people to Roomie');
  const invite = async () => {
    if (Platform.OS !== 'web' || typeof navigator.share === 'function') {
      // Closing the share sheet counts as an error, and needs no message.
      const content = Platform.OS === 'web' ? { message, url: link } : { message: `${message} ${link}` };
      return Share.share(content).catch(() => {});
    }
    try {
      await navigator.clipboard.writeText(`${message} ${link}`);
      setLabel('Invite copied. Paste it anywhere');
    } catch {
      setLabel('Copy this page’s address to invite people');
    }
  };
  return <Button label={label} onPress={invite} />;
}
