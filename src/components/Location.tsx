import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { messageOf, updateProfile } from '../backend/api';
import type { MyProfile } from '../backend/api';
import { useSession } from '../state/SessionContext';
import { colors } from '../theme/colors';
import { Button } from './Button';
import { Problem } from './Field';

// Moves a place to the nearest point of a grid about 2 km wide, so the exact spot never leaves the device.
const roughly = (degrees: number) => Number((Math.round(degrees / 0.02) * 0.02).toFixed(2));

function askForLocation(): Promise<{ near_lat: number; near_lng: number }> {
  return new Promise((done, fail) => {
    if (Platform.OS !== 'web' || !('geolocation' in navigator)) {
      return fail(new Error('Please turn this on from the Roomie website.'));
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => done({ near_lat: roughly(coords.latitude), near_lng: roughly(coords.longitude) }),
      ({ code }) =>
        fail(
          new Error(
            code === 1
              ? 'Your browser didn’t allow it. Allow location for this site in your browser’s settings, then try again.'
              : 'We couldn’t find your location. Try again in a moment.',
          ),
        ),
      { timeout: 15000, maximumAge: 600000 },
    );
  });
}

export function Location({ profile }: { profile: MyProfile }) {
  const { refresh } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const isOn = profile.near_lat !== null;

  const change = async (find: () => Promise<{ near_lat: number | null; near_lng: number | null }>) => {
    setBusy(true);
    setProblem('');
    try {
      await updateProfile(profile.id, await find());
      await refresh();
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(false);
  };

  return (
    <View style={styles.box}>
      <Text style={styles.text}>
        {isOn
          ? 'On. You and others who share their location see roughly how far apart you are. Update it if you move.'
          : 'See roughly how far away people are, like “About 7 km away”. They see the same about you. We never save your exact spot.'}
      </Text>
      <Problem>{problem}</Problem>
      <Button
        label={busy ? 'Finding you…' : isOn ? 'Update my location' : 'Show distance'}
        variant="secondary"
        onPress={() => change(askForLocation)}
        disabled={busy}
      />
      {isOn ? (
        <Button
          label="Turn off and delete my location"
          variant="secondary"
          onPress={() => change(async () => ({ near_lat: null, near_lng: null }))}
          disabled={busy}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 8, gap: 10 },
  text: { fontSize: 16, lineHeight: 23, color: colors.text },
});
