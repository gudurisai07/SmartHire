import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { LoadingState } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';

export default function CandidateLayout() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!session) return <Redirect href="/login" />;
  if (session.role !== 'CANDIDATE') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 72, paddingTop: 7, paddingBottom: 8, elevation: 12, shadowColor: colors.midnight, shadowOpacity: 0.08, shadowRadius: 12 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarLabel: 'Home', tabBarIcon: ({ color }) => <BootstrapIcon name="house" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="jobs" options={{ title: 'Find jobs', tabBarLabel: 'Find jobs', tabBarIcon: ({ color }) => <BootstrapIcon name="briefcase" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="chat" options={{ title: 'Career assistant', tabBarLabel: 'Assistant', tabBarIcon: ({ color }) => <BootstrapIcon name="chat-dots" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="applications" options={{ title: 'Applications', tabBarLabel: 'Activity', tabBarIcon: ({ color }) => <BootstrapIcon name="file-earmark-check" size={21} color={color || colors.green} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarLabel: 'Profile', tabBarIcon: ({ color }) => <BootstrapIcon name="person" size={21} color={color || colors.green} /> }} />
    </Tabs>
  );
}
