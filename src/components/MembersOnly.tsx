import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import type { MyProfile } from '../backend/api';
import { useSession } from '../state/SessionContext';
import { Button } from './Button';
import { Page } from './Page';

type MembersOnlyProps = { needsPhotos?: boolean; children: (profile: MyProfile) => ReactNode };

// Shows a screen only to someone who is logged in and has a profile, with photos if needed.
export function MembersOnly({ needsPhotos = false, children }: MembersOnlyProps) {
  const { status, profile, error, refresh } = useSession();
  if (status === 'signedOut') return <Redirect href="/" />;
  if (status === 'needsProfile') return <Redirect href="/signup" />;
  if (status === 'error') {
    return <Page title="We couldn’t load Roomie" intro={error} footer={<Button label="Try again" onPress={refresh} />} />;
  }
  if (!profile) return <Page title="Opening the door…" />;
  if (needsPhotos && profile.photos.length < 2) return <Redirect href="/photos" />;
  return children(profile);
}
