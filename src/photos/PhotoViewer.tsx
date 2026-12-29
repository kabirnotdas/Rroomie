import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { fileUrls } from '../backend/api';
import { colors } from '../theme/colors';

type PhotoViewerProps = { files: string[]; name: string; height: number };

// Someone's photos, one at a time. Tap the right or left side to move between them.
export function PhotoViewer({ files, name, height }: PhotoViewerProps) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const [index, setIndex] = useState(0);
  const key = files.join();
  useEffect(() => {
    let active = true;
    setIndex(0);
    fileUrls('photos', key ? key.split(',') : []).then(
      (links) => active && setUrls(links),
      () => active && setUrls({}),
    );
    return () => {
      active = false;
    };
  }, [key]);

  const url = urls?.[files[index]];
  const last = files.length - 1;
  return (
    <View style={[styles.frame, { height }]}>
      {url ? (
        <Image source={{ uri: url }} style={styles.photo} resizeMode="cover" accessibilityLabel={`${name}, photo ${index + 1} of ${files.length}`} />
      ) : urls ? (
        <Text style={styles.missing}>{height > 150 ? 'No photo to show' : ''}</Text>
      ) : null}
      {files.length > 1 ? (
        <>
          <View style={styles.sides}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous photo" onPress={() => setIndex(Math.max(0, index - 1))} style={styles.side} />
            <Pressable accessibilityRole="button" accessibilityLabel="Next photo" onPress={() => setIndex(index === last ? 0 : index + 1)} style={styles.side} />
          </View>
          <View style={styles.bars} pointerEvents="none">
            {files.map((file, i) => (
              <View key={file} style={[styles.bar, i === index && styles.barOn]} />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden', backgroundColor: colors.scene, justifyContent: 'center' },
  photo: { width: '100%', height: '100%' },
  missing: { textAlign: 'center', fontSize: 15, color: colors.textMuted },
  sides: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' },
  side: { flex: 1 },
  bars: { position: 'absolute', bottom: 10, left: 14, right: 14, flexDirection: 'row', gap: 5 },
  // White with a dark edge, because it sits on photos of any colour.
  bar: { flex: 1, height: 5, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)', backgroundColor: 'rgba(255,255,255,0.45)' },
  barOn: { backgroundColor: '#FFFFFF' },
});
