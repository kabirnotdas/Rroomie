import { Platform } from 'react-native';

// Inter, a plain and very readable typeface. The website loads it in web/index.html.
// The Android app uses the phone's own font for now.
export const display = Platform.OS === 'web' ? 'Inter, system-ui, sans-serif' : undefined;
