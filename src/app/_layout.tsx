import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ProfilesProvider } from '../state/ProfilesContext';
import { SessionProvider } from '../state/SessionContext';
import { colors } from '../theme/colors';

// Wraps every screen. Each file in src/app is one screen in this stack.
export default function RootLayout() {
  return (
    <ProfilesProvider>
      <SessionProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          title: '',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.primary,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
      </Stack>
      </SessionProvider>
    </ProfilesProvider>
  );
}
