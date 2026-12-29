import { Appearance, Platform } from 'react-native';

import { palettes } from './palettes';
import type { ColorName } from './palettes';

// The website uses CSS variables, so it can switch between light and dark instantly.
// The Android app follows the phone's setting when it starts.
const native = palettes[Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'];
export const colors = Object.fromEntries(
  Object.entries(native).map(([name, value]) => [name, Platform.OS === 'web' ? `var(--${name})` : value]),
) as Record<ColorName, string>;
