import { Stack } from 'expo-router';
import { AuthProvider } from '@/auth/AuthContext';
import { SettingsProvider } from '@/settings/SettingsContext';
import { colors } from '@/constants/theme';

export default function RootLayout() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </AuthProvider>
    </SettingsProvider>
  );
}
