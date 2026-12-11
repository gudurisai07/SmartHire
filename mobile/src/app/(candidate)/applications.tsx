import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import type { Application } from '@/lib/models';
import { Card, LoadingState, Notice, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function CandidateApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    apiJson<Application[]>('/api/applications/my')
      .then((items) => {
        if (active) {
          setApplications(items);
          setError('');
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load applications.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []));

  return (
    <Screen title="Your applications" subtitle="Track progress and interview details for every role.">
      {error ? <Notice message={error} /> : null}
      {loading && !applications.length ? <LoadingState label="Loading your applications…" /> : null}
      {!loading && !applications.length && !error ? <Card><Text style={styles.empty}>No applications yet. Browse jobs to find your next opportunity.</Text></Card> : null}
      {applications.map((application) => (
        <Card key={application.id} style={styles.card}>
          <View style={styles.top}>
            <Text style={styles.title}>{application.jobTitle}</Text>
            <Text style={[styles.status, statusStyles[application.status] || styles.neutral]}>
              {application.status.replaceAll('_', ' ')}
            </Text>
          </View>
          <Text style={styles.meta}>
            Applied {application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : 'recently'}
            {' · '}{application.method === 'WITH_RESUME' ? 'Resume attached' : 'Manual application'}
          </Text>
          {application.coverLetter ? <Text style={styles.cover} numberOfLines={3}>{application.coverLetter}</Text> : null}
          {application.interviewScheduledAt ? (
            <View style={styles.interview}>
              <Text style={styles.interviewTitle}>Interview scheduled</Text>
              <Text style={styles.interviewDetails}>
                {application.interviewScheduledAt.replace('T', ' ')}
                {application.interviewTimeZone ? ` (${application.interviewTimeZone})` : ''}
              </Text>
              {application.interviewDetails ? <Text style={styles.interviewDetails}>{application.interviewDetails}</Text> : null}
            </View>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const statusStyles = StyleSheet.create({
  APPLIED: { color: colors.blue },
  UNDER_REVIEW: { color: colors.amber },
  SHORTLISTED: { color: colors.success },
  REJECTED: { color: colors.danger },
  SELECTED: { color: colors.success },
});

const styles = StyleSheet.create({
  card: { gap: 9 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  title: { flex: 1, color: colors.midnight, fontSize: 16, fontWeight: '900' },
  status: { fontSize: 10, fontWeight: '900' },
  neutral: { color: colors.muted },
  meta: { color: colors.muted, fontSize: 12 },
  cover: { color: colors.ink, fontSize: 13, lineHeight: 19 },
  interview: { gap: 5, padding: 12, borderRadius: 12, backgroundColor: colors.successSoft },
  interviewTitle: { color: colors.success, fontSize: 12, fontWeight: '900' },
  interviewDetails: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 20 },
});
