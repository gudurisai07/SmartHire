import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { LoadingState } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';

export default function RecruiterLayout() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!session) return <Redirect href="/login" />;
  if (session.role !== 'RECRUITER') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 70, paddingTop: 6, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Overview', tabBarLabel: 'Overview', tabBarIcon: ({ color }) => <BootstrapIcon name="speedometer2" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="jobs" options={{ title: 'Job postings', tabBarLabel: 'Jobs', tabBarIcon: ({ color }) => <BootstrapIcon name="briefcase" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="applicants" options={{ title: 'Applicants', tabBarLabel: 'Applicants', tabBarIcon: ({ color }) => <BootstrapIcon name="people" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Company profile', tabBarLabel: 'Company', tabBarIcon: ({ color }) => <BootstrapIcon name="building" size={21} color={color || colors.green} /> }} />
    </Tabs>
  );
}
