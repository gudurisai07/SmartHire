import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import type { Job, RecruiterStats } from '@/lib/models';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { colors } from '@/constants/theme';

export default function RecruiterHome() {
  const { session, logout } = useAuth();
  const [stats, setStats] = useState<RecruiterStats | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reportPhotoError = useCallback((message: string) => setPhotoError(message), []);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiJson<RecruiterStats>('/api/analytics/recruiter'),
      apiJson<Job[]>('/api/jobs/mine'),
    ])
      .then(([nextStats, nextJobs]) => {
        if (!active) return;
        setStats(nextStats);
        setJobs(nextJobs);
        setError('');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load your overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    let active = true;
    apiJson<{ photoPath: string | null }>('/api/recruiters/profile')
      .then((profile) => {
        if (!active) return;
        setPhotoPath(profile.photoPath);
        setPhotoError('');
      })
      .catch((reason: unknown) => {
        if (active) setPhotoError(reason instanceof Error ? reason.message : 'Could not load your profile photo.');
      });
    return () => { active = false; };
  }, []));

  if (loading && !stats) return <LoadingState />;

  return (
    <Screen
      title={`Hello, ${session?.name?.split(' ')[0] || 'recruiter'}`}
      subtitle="Your hiring workspace at a glance."
      action={(
        <View style={styles.headerActions}>
          <ProfileAvatar
            name={session?.name || 'Recruiter'}
            onLoadError={reportPhotoError}
            onPress={() => router.push('/(recruiter)/profile')}
            photoEndpoint="/api/recruiters/photo"
            photoPath={photoPath}
            size={40}
          />
          <Button compact variant="text" title="Settings" icon="gear" onPress={() => router.push('/settings')} />
          <Button compact variant="text" title="Sign out" icon="box-arrow-right" onPress={() => void logout()} />
        </View>
      )}
    >
      {error ? <Notice message={error} /> : null}
      {photoError ? <Notice message={photoError} tone="warning" /> : null}
      <View style={styles.stats}>
        <Stat value={stats?.totalJobs ?? 0} label="Job postings" icon="briefcase" />
        <Stat value={stats?.totalApplications ?? 0} label="Applicants" icon="people" />
        <Stat value={stats?.shortlistedCandidates ?? 0} label="Shortlisted" icon="person-check" />
      </View>
      <Card style={styles.hero}>
        <Text style={styles.heroTag}>SMARTER HIRING STARTS HERE</Text>
        <Text style={styles.heroTitle}>Build your next great team.</Text>
        <Text style={styles.heroCopy}>Manage openings, follow applicants, and keep every hiring decision moving.</Text>
      </Card>
      <SectionTitle>Your job postings</SectionTitle>
      {jobs.length ? jobs.slice(0, 4).map((job) => (
        <Card key={job.id} style={styles.job}>
          <View style={styles.jobTop}>
            <Text style={styles.jobTitle}>{job.title}</Text>
            <Text style={[styles.status, job.active ? styles.active : styles.inactive]}>{job.active ? 'ACTIVE' : 'CLOSED'}</Text>
          </View>
          <Text style={styles.jobMeta}>{[job.location, job.employmentType].filter(Boolean).join(' · ') || 'No location set'}</Text>
        </Card>
      )) : (
        <Card><Text style={styles.empty}>You have not posted a job yet. Create your first opening from the Jobs tab.</Text></Card>
      )}
      {loading ? <Text style={styles.refreshing}>Refreshing overview…</Text> : null}
    </Screen>
  );
}

function Stat({ value, label, icon }: { value: number; label: string; icon: 'briefcase' | 'people' | 'person-check' }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statTop}>
        <Text style={styles.statValue}>{value}</Text>
        <View style={styles.statIcon}><BootstrapIcon name={icon} size={16} color={colors.green} /></View>
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stats: { flexDirection: 'row', gap: 9 },
  stat: { flex: 1, minHeight: 88, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.paper },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  statValue: { color: colors.midnight, fontSize: 24, fontWeight: '900' },
  statIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.limeSoft },
  statLabel: { marginTop: 3, color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  hero: { padding: 21, backgroundColor: colors.midnight, borderColor: colors.midnight },
  heroTag: { color: colors.lime, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  heroTitle: { color: colors.white, fontSize: 25, lineHeight: 31, fontWeight: '900' },
  heroCopy: { color: '#c4cbd0', fontSize: 13, lineHeight: 20 },
  job: { gap: 6 },
  jobTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  jobTitle: { flex: 1, color: colors.midnight, fontSize: 15, fontWeight: '800' },
  jobMeta: { color: colors.muted, fontSize: 12 },
  status: { fontSize: 9, fontWeight: '900' },
  active: { color: colors.success },
  inactive: { color: colors.muted },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  refreshing: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
