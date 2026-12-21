import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { LoadingState } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';

export default function RecruiterLayout() {
  const { session, loading } = useAuth();
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  if (loading) return <LoadingState />;
  if (!session) return <Redirect href="/welcome" />;
  if (session.role !== 'RECRUITER') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.line,
          height: 72,
          paddingTop: 7,
          paddingBottom: 10,
          elevation: 14,
          shadowColor: '#000000',
          shadowOpacity: darkMode ? 0.32 : 0.08,
          shadowRadius: 12,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Overview', tabBarLabel: 'Overview', tabBarIcon: ({ color }) => <BootstrapIcon name="speedometer2" size={21} color={color || palette.accent} /> }} />
      <Tabs.Screen name="jobs" options={{ title: 'Job postings', tabBarLabel: 'Jobs', tabBarIcon: ({ color }) => <BootstrapIcon name="briefcase" size={21} color={color || palette.accent} /> }} />
      <Tabs.Screen name="applicants" options={{ title: 'Applicants', tabBarLabel: 'Applicants', tabBarIcon: ({ color }) => <BootstrapIcon name="people" size={21} color={color || palette.accent} /> }} />
      <Tabs.Screen name="chat" options={{ title: 'Hiring assistant', tabBarLabel: 'Assistant', tabBarIcon: ({ color }) => <BootstrapIcon name="chat-dots" size={21} color={color || palette.accent} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Company profile', tabBarLabel: 'Company', tabBarIcon: ({ color }) => <BootstrapIcon name="building" size={21} color={color || palette.accent} /> }} />
    </Tabs>
  );
}
