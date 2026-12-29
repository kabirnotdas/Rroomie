import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';

import { messageOf, sendPhotoCheck, startPhotoCheck } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { shrink } from '../photos/photos';
import { poses } from '../photos/poses';
import { colors } from '../theme/colors';

export default function SelfieScreen() {
  return <MembersOnly needsPhotos>{(profile) => <Selfie id={profile.id} />}</MembersOnly>;
}

// Takes a picture with the camera, never from the gallery, in a pose nobody could plan for.
function Selfie({ id }: { id: string }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [pose, setPose] = useState(0);
  const [shot, setShot] = useState<{ picture: Blob; url: string } | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    // Switches the camera off when leaving this screen.
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try {
      await action();
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(false);
  };
  const start = () =>
    run(async () => {
      if (Platform.OS !== 'web' || !navigator.mediaDevices) {
        throw new Error('This browser can’t use the camera. Open Roomie in Chrome or Safari.');
      }
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }).catch(() => {
        throw new Error('Roomie needs your camera for this. Allow it in your browser, then try again.');
      });
      try {
        setPose(await startPhotoCheck());
      } catch (error) {
        camera.getTracks().forEach((track) => track.stop());
        throw error;
      }
      setShot(null);
      setStream(camera);
    });
  const take = () =>
    run(async () => {
      const { videoWidth, videoHeight } = video.current!;
      if (!videoWidth) throw new Error('The camera is still starting. Try again in a second.');
      const picture = await shrink(video.current!, videoWidth, videoHeight);
      setShot({ picture, url: URL.createObjectURL(picture) });
      setStream(null);
    });
  const send = () =>
    run(async () => {
      await sendPhotoCheck(id, shot!.picture);
      setSent(true);
    });

  if (sent) {
    return (
      <Page
        title="Thanks, we got it"
        intro="A person on the Roomie team will compare it with your photos. If it matches, your profile shows “Photos checked”. We then delete the selfie."
        footer={<Button label="Done" onPress={() => router.replace('/me')} />}
      />
    );
  }
  const footer = shot ? (
    <>
      <Button label={busy ? 'Sending…' : 'Send selfie'} onPress={send} disabled={busy} />
      <Button label="Take it again" variant="secondary" onPress={start} disabled={busy} />
    </>
  ) : stream ? (
    <Button label="Take selfie" onPress={take} disabled={busy} />
  ) : (
    <Button label="Open camera" onPress={start} disabled={busy} />
  );
  return (
    <Page
      title={stream || shot ? poses[pose] : 'Show that it’s really you'}
      intro={
        stream || shot
          ? 'Keep your whole face in the picture, with good light.'
          : 'Take a live selfie in a pose we choose. A person on the Roomie team compares it with your photos, then deletes it. Nobody else sees it. This is optional.'
      }
      footer={
        <>
          <Problem>{problem}</Problem>
          {footer}
        </>
      }
    >
      {shot ? (
        <Image source={{ uri: shot.url }} style={styles.picture} resizeMode="contain" accessibilityLabel="Your selfie" />
      ) : stream ? (
        <View style={styles.picture}>
          <video ref={video} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'contain', transform: 'scaleX(-1)' }} />
        </View>
      ) : (
        <Text style={styles.note}>
          Your badge will say your photos were checked. It isn’t an ID check, so always meet people in public first.
        </Text>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  picture: { marginTop: 18, width: '100%', height: 340, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.scene },
  note: { marginTop: 18, fontSize: 15, lineHeight: 22, color: colors.textMuted },
});
