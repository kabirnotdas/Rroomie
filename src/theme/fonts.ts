import { Platform } from 'react-native';

// Schibsted Grotesk, drawn for newspapers. The website loads it in web/index.html.
// The Android app uses the phone's own font for now.
export const display = Platform.OS === 'web' ? "'Schibsted Grotesk', system-ui, sans-serif" : undefined;
