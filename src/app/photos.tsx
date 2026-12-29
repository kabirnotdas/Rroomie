import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { fileUrls, messageOf, tidyFiles, updateProfile } from '../backend/api';
import type { MyProfile } from '../backend/api';
import { Button } from '../components/Button';
import { Problem } from '../components/Field';
import { MembersOnly } from '../components/MembersOnly';
import { Page } from '../components/Page';
import { PhotoPicker } from '../photos/PhotoPicker';
import { photosProblem, uploadPhotos } from '../photos/photos';
import type { Photo } from '../photos/photos';
import { useSession } from '../state/SessionContext';

export default function PhotosScreen() {
  return <MembersOnly>{(profile) => <Photos profile={profile} />}</MembersOnly>;
}

function Photos({ profile }: { profile: MyProfile }) {
  const router = useRouter();
  const { refresh } = useSession();
  const [saved] = useState(profile.photos);
  const [photos, setPhotos] = useState<Photo[] | null>(saved.length === 0 ? [] : null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (saved.length === 0) return;
    fileUrls('photos', saved).then(
      (urls) => setPhotos(saved.map((file) => ({ file, url: urls[file] ?? '' }))),
      (error) => setProblem(messageOf(error)),
    );
  }, [saved]);

  const save = async () => {
    const wrong = photosProblem(photos!);
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    try {
      const files = await uploadPhotos(photos!, setPhotos);
      if (files.join() !== saved.join()) {
        await updateProfile(profile.id, { photos: files });
        await tidyFiles('photos', profile.id, files);
        await tidyFiles('selfies', profile.id); // new photos cancel a waiting check
        await refresh();
      }
      router.replace(saved.length === 0 ? '/discover' : '/me');
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  };

  return (
    <Page
      title={saved.length === 0 ? 'Add your photos' : 'Change your photos'}
      intro={
        saved.length === 0
          ? 'Everyone on Roomie shows at least 2 photos, so you know who you’re talking to. Nobody can see you until you add yours.'
          : 'If your photos were checked with a selfie, changing them means checking again.'
      }
      footer={
        <>
          <Problem>{problem}</Problem>
          <Button label={busy ? 'Saving…' : 'Save photos'} onPress={save} disabled={busy || !photos} />
        </>
      }
    >
      {photos ? <PhotoPicker photos={photos} onChange={setPhotos} /> : null}
    </Page>
  );
}
