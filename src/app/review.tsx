import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { decidePhotoCheck, fileUrls, messageOf, nextPhotoCheck } from '../backend/api';
import type { PhotoCheck } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { poses } from '../photos/poses';
import { colors } from '../theme/colors';

export default function ReviewScreen() {
  return <MembersOnly>{() => <Review />}</MembersOnly>;
}

// For the Roomie team only. The database refuses everyone else.
function Review() {
  const [check, setCheck] = useState<PhotoCheck | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const next = await nextPhotoCheck();
      if (next) setUrls({ ...(await fileUrls('photos', next.photos)), ...(await fileUrls('selfies', [next.selfie])) });
      setCheck(next);
    } catch (error) {
      setProblem(messageOf(error));
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const decide = async (approved: boolean) => {
    setLoading(true);
    setProblem('');
    try {
      await decidePhotoCheck(check!, approved);
    } catch (error) {
      setProblem(messageOf(error));
    }
    await load();
  };

  if (!check) {
    return <Page title={loading ? 'Loading…' : 'No selfies to check'}>{<Problem>{problem}</Problem>}</Page>;
  }
  return (
    <Page
      title={`Is this ${check.name}?`}
      intro={`We asked for: “${poses[check.pose]}”. Approve only if the pose is right and every photo shows this same person. If you aren’t sure, choose No.`}
      footer={
        <>
          <Problem>{problem}</Problem>
          <Button label="Yes, same person" onPress={() => decide(true)} disabled={loading || !urls[check.selfie]} />
          <Button label="No, or not sure" variant="secondary" onPress={() => decide(false)} disabled={loading} />
        </>
      }
    >
      <Text style={styles.label}>Live selfie</Text>
      <Image source={{ uri: urls[check.selfie] }} style={styles.selfie} resizeMode="contain" accessibilityLabel="Selfie" />
      <Text style={styles.label}>Profile photos</Text>
      <View style={styles.photos}>
        {check.photos.map((file, index) => (
          <Image key={file} source={{ uri: urls[file] }} style={styles.photo} resizeMode="contain" accessibilityLabel={`Photo ${index + 1}`} />
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: 18, marginBottom: 8, fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  selfie: { width: '100%', height: 300, borderRadius: 16, backgroundColor: colors.scene },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 160, height: 210, borderRadius: 14, backgroundColor: colors.scene },
});
