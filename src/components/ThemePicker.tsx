import { useState } from 'react';
import { Platform, View } from 'react-native';

import { getTheme, setTheme } from '../theme/themeChoice';
import type { ThemeChoice } from '../theme/themeChoice';
import { Chip } from './Choices';

const choices: { id: ThemeChoice; label: string }[] = [
  { id: 'auto', label: 'Same as my device' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function ThemePicker() {
  const [current, setCurrent] = useState<ThemeChoice>(() => (Platform.OS === 'web' ? getTheme() : 'auto'));
  return (
    <View role="radiogroup" aria-label="Appearance" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      {choices.map(({ id, label }) => (
        <Chip
          key={id}
          label={label}
          role="radio"
          selected={current === id}
          onPress={() => {
            setTheme(id);
            setCurrent(id);
          }}
        />
      ))}
    </View>
  );
}
