import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/auth/AuthContext';
import { SettingsProvider, useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';

function ThemedStack() {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  return (
    <>
      <StatusBar style={palette.statusBarStyle} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          contentStyle: { backgroundColor: palette.background },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <ThemedStack />
      </AuthProvider>
    </SettingsProvider>
  );
}
