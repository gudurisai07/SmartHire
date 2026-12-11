import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, LoadingState, Notice, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

type AdminStats = {
  totalCandidates: number;
  totalRecruiters: number;
  totalJobs: number;
  totalApplications: number;
};

export default function AdminScreen() {
  const { session, logout } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    apiJson<AdminStats>('/api/analytics/admin')
      .then((value) => {
        if (active) {
          setStats(value);
          setError('');
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load admin analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []));

  if (loading) return <LoadingState label="Loading platform overview…" />;

  return (
    <Screen
      title="Platform overview"
      subtitle={`Signed in as ${session?.name || 'administrator'}.`}
      action={<Button compact variant="text" title="Sign out" onPress={() => void logout()} />}
    >
      {error ? <Notice message={error} /> : null}
      <View style={styles.grid}>
        <Stat label="Candidates" value={stats?.totalCandidates ?? 0} />
        <Stat label="Recruiters" value={stats?.totalRecruiters ?? 0} />
        <Stat label="Job postings" value={stats?.totalJobs ?? 0} />
        <Stat label="Applications" value={stats?.totalApplications ?? 0} />
      </View>
      <Card>
        <Text style={styles.cardTitle}>SmartHire administration</Text>
        <Text style={styles.copy}>Platform analytics are connected to your SmartHire backend. User management is available in the web admin workspace.</Text>
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', minHeight: 96, justifyContent: 'center', padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.paper },
  value: { color: colors.midnight, fontSize: 26, fontWeight: '900' },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  cardTitle: { color: colors.midnight, fontSize: 16, fontWeight: '900' },
  copy: { color: colors.muted, fontSize: 13, lineHeight: 20 },
});
