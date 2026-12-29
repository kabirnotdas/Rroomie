import { Platform } from 'react-native';

// Baloo 2 is a rounded typeface from an Indian type studio. The website loads it
// in web/index.html. The Android app uses the phone's own font for now.
export const display = Platform.OS === 'web' ? "'Baloo 2', system-ui, sans-serif" : undefined;
