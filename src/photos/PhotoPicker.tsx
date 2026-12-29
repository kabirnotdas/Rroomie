import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Problem } from '../components/Field';
import { colors } from '../theme/colors';
import { maxPhotos, minPhotos, shrink } from './photos';
import type { Photo } from './photos';

type PhotoPickerProps = { photos: Photo[]; onChange: (photos: Photo[]) => void };

export function PhotoPicker({ photos, onChange }: PhotoPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');

  const add = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])].slice(0, maxPhotos - photos.length);
    event.target.value = '';
    setProblem('');
    const added: Photo[] = [];
    for (const file of files) {
      try {
        const bitmap = await createImageBitmap(file);
        const picture = await shrink(bitmap, bitmap.width, bitmap.height);
        added.push({ picture, url: URL.createObjectURL(picture) });
      } catch {
        setProblem('We couldn’t open one of those photos. Try a JPG or PNG photo.');
      }
    }
    onChange([...photos, ...added]);
  };

  return (
    <View style={styles.box}>
      <Text style={styles.label}>Your photos</Text>
      <Text style={styles.hint}>
        Add at least {minPhotos} clear photos of yourself, up to {maxPhotos}. No group photos, celebrities or cartoons. The first one is
        your main photo.
      </Text>
      <View style={styles.grid}>
        {photos.map((photo, index) => (
          <View key={photo.url} style={styles.cell}>
            <Image source={{ uri: photo.url }} style={styles.photo} accessibilityLabel={`Your photo ${index + 1}`} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${index + 1}`}
              onPress={() => onChange(photos.filter((other) => other !== photo))}
              style={styles.remove}
            >
              <Text style={styles.removeText}>×</Text>
            </Pressable>
          </View>
        ))}
        {photos.length < maxPhotos ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add photos"
            onPress={() =>
              Platform.OS === 'web' ? input.current?.click() : setProblem('Please add photos on the Roomie website for now.')
            }
            style={[styles.cell, styles.add]}
          >
            <Text style={styles.plus}>+</Text>
            <Text style={styles.addText}>Add photo</Text>
          </Pressable>
        ) : null}
      </View>
      {Platform.OS === 'web' ? (
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={add} data-testid="photos" />
      ) : null}
      <Problem>{problem}</Problem>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 22, gap: 6 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.text },
  hint: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  cell: { width: 100, height: 128, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.soft },
  photo: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  removeText: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 27,
    color: colors.text,
    backgroundColor: colors.card,
  },
  add: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted },
  plus: { fontSize: 30, lineHeight: 34, color: colors.primary },
  addText: { fontSize: 14, lineHeight: 20, color: colors.text },
});
