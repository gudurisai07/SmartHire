import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import { apiJson } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { colors } from '@/constants/theme';
import type { Application, CandidateProfile, CandidateStats } from '@/lib/models';

export default function CandidateHome() {
  const { session, logout } = useAuth();
  const [stats, setStats] = useState<CandidateStats | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reportPhotoError = useCallback((message: string) => setPhotoError(message), []);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiJson<CandidateStats>('/api/analytics/candidate'),
      apiJson<Application[]>('/api/applications/my'),
    ])
      .then(([nextStats, nextApplications]) => {
        if (!active) return;
        setStats(nextStats);
        setApplications(nextApplications);
        setError('');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load your dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    let active = true;
    apiJson<CandidateProfile>('/api/candidates/profile')
      .then((profile) => {
        if (!active) return;
        setProfile({ ...profile, educationHistory: profile.educationHistory || [] });
        setPhotoPath(profile.photoPath);
        setPhotoError('');
      })
      .catch((reason: unknown) => {
        if (active) setPhotoError(reason instanceof Error ? reason.message : 'Could not load your profile photo.');
      });
    return () => { active = false; };
  }, []));

  const profileItems = [
    profile?.name,
    profile?.phone,
    profile?.location,
    profile?.educationHistory?.length || profile?.education,
    profile?.experienceYears,
    profile?.skills,
    profile?.experience,
    profile?.professionalSummary,
    profile?.resumePath,
    profile?.photoPath,
  ];
  const profileCompletion = profile
    ? Math.round((profileItems.filter((value) => value != null && String(value).trim() !== '').length / profileItems.length) * 100)
    : 0;

  if (loading && !stats) return <LoadingState />;

  return (
    <Screen
      title={`Hi, ${session?.name?.split(' ')[0] || 'there'}!`}
      subtitle="Your next opportunity starts here."
      action={(
        <View style={styles.headerActions}>
          <ProfileAvatar
            name={session?.name || 'Candidate'}
            onLoadError={reportPhotoError}
            onPress={() => router.push('/(candidate)/profile')}
            photoEndpoint="/api/candidates/photo"
            photoPath={photoPath}
            size={40}
          />
          <Button compact variant="text" title="Sign out" icon="box-arrow-right" onPress={() => void logout()} />
        </View>
      )}
    >
      {error ? <Notice message={error} /> : null}
      {photoError ? <Notice message={photoError} tone="warning" /> : null}
      <View style={styles.stats}>
        <Stat value={stats?.jobsApplied ?? 0} label="Applications" icon="briefcase" onPress={() => router.push('/(candidate)/applications')} />
        <Stat value={stats?.shortlistedApplications ?? 0} label="Shortlisted" icon="person-check" onPress={() => router.push('/(candidate)/applications')} />
        <Stat value={stats?.resumeAnalysisScore ?? 0} label="Resume score" icon="file-earmark-check" onPress={() => router.push('/(candidate)/profile')} />
      </View>
      <Card style={styles.hero}>
        <View style={styles.pill}><Text style={styles.pillText}>YOUR CAREER, IN MOTION</Text></View>
        <Text style={styles.heroTitle}>Make your next move count.</Text>
        <Text style={styles.heroCopy}>Find roles that fit your skills and keep every application in one place.</Text>
        <Button compact variant="secondary" title="Explore open jobs" icon="search" onPress={() => router.push('/(candidate)/jobs')} />
      </Card>
      <Card style={styles.profileCard}>
        <View style={styles.profileHeading}>
          <View><Text style={styles.profileEyebrow}>PROFILE STRENGTH</Text><Text style={styles.profileTitle}>Make your profile stand out</Text></View>
          <Text style={styles.profilePercent}>{profileCompletion}%</Text>
        </View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${profileCompletion}%` }]} /></View>
        <Text style={styles.profileHint}>Resume analysis can fill missing skills, education, experience, and summary details.</Text>
        <Button compact title={profile?.resumePath ? 'Review profile and resume' : 'Complete your profile'} icon="person" onPress={() => router.push('/(candidate)/profile')} />
      </Card>
      <SectionTitle>Quick actions</SectionTitle>
      <View style={styles.quickActions}>
        <QuickAction
          icon="search"
          title="Find a role"
          subtitle="Browse open jobs"
          onPress={() => router.push('/(candidate)/jobs')}
        />
        <QuickAction
          icon="file-earmark-check"
          title="Track progress"
          subtitle="View applications"
          onPress={() => router.push('/(candidate)/applications')}
        />
        <QuickAction
          icon="person"
          title="My profile"
          subtitle="Education and resume"
          onPress={() => router.push('/(candidate)/profile')}
        />
        <QuickAction
          icon="chat-dots"
          title="Career assistant"
          subtitle="Ask Gemini"
          onPress={() => router.push('/(candidate)/chat')}
        />
      </View>
      <SectionTitle>Recent applications</SectionTitle>
      {applications.length ? applications.slice(0, 3).map((application) => (
        <Card key={application.id} style={styles.application}>
          <View style={styles.applicationHeader}>
            <Text style={styles.jobTitle}>{application.jobTitle}</Text>
            <Text style={[styles.status, statusStyles[application.status] || styles.statusDefault]}>
              {application.status.replaceAll('_', ' ')}
            </Text>
          </View>
          <Text style={styles.appliedText}>
            Applied {application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : 'recently'}
            {application.interviewScheduledAt ? ' · Interview scheduled' : ''}
          </Text>
          {application.interviewScheduledAt ? (
            <Text style={styles.interviewText}>
              {application.interviewScheduledAt.replace('T', ' ')} {application.interviewTimeZone ? `(${application.interviewTimeZone})` : ''}
            </Text>
          ) : null}
        </Card>
      )) : (
        <Card><Text style={styles.empty}>You have not applied to any jobs yet. Explore open roles to get started.</Text></Card>
      )}
      {loading ? <Text style={styles.refreshing}>Refreshing dashboard…</Text> : null}
    </Screen>
  );
}

function Stat({ value, label, icon, onPress }: { value: number; label: string; icon: 'briefcase' | 'person-check' | 'file-earmark-check'; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.stat, pressed && styles.quickActionPressed]}>
      <View style={styles.statTop}>
        <Text style={styles.statValue}>{value}</Text>
        <View style={styles.statIcon}><BootstrapIcon name={icon} size={16} color={colors.green} /></View>
      </View>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

function QuickAction({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: 'search' | 'file-earmark-check' | 'person' | 'chat-dots';
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}>
      <View style={styles.quickIcon}><BootstrapIcon name={icon} size={19} color={colors.green} /></View>
      <Text style={styles.quickTitle}>{title}</Text>
      <Text style={styles.quickSubtitle}>{subtitle}</Text>
    </Pressable>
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stats: { flexDirection: 'row', gap: 9 },
  stat: { flex: 1, minHeight: 88, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.paper },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  statValue: { color: colors.midnight, fontSize: 24, fontWeight: '900' },
  statIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.limeSoft },
  statLabel: { marginTop: 3, color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  hero: { padding: 21, backgroundColor: colors.midnight, borderColor: colors.midnight },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: '#283744' },
  pillText: { color: colors.lime, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  heroTitle: { color: colors.white, fontSize: 25, lineHeight: 31, fontWeight: '900' },
  heroCopy: { color: '#c4cbd0', fontSize: 13, lineHeight: 20 },
  profileCard: { gap: 11, backgroundColor: '#fafaff' },
  profileHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  profileEyebrow: { color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  profileTitle: { marginTop: 4, color: colors.midnight, fontSize: 15, fontWeight: '800' },
  profilePercent: { color: colors.green, fontSize: 19, fontWeight: '900' },
  progressTrack: { height: 8, overflow: 'hidden', borderRadius: 8, backgroundColor: colors.line },
  progressFill: { height: '100%', borderRadius: 8, backgroundColor: colors.green },
  profileHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickAction: { flexBasis: '47%', flexGrow: 1, minHeight: 112, padding: 13, justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.paper },
  quickActionPressed: { opacity: 0.75, transform: [{ scale: 0.99 }] },
  quickIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.limeSoft },
  quickTitle: { color: colors.midnight, fontSize: 13, fontWeight: '800' },
  quickSubtitle: { color: colors.muted, fontSize: 11 },
  application: { gap: 8 },
  applicationHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  jobTitle: { flex: 1, color: colors.midnight, fontSize: 15, fontWeight: '800' },
  status: { fontSize: 10, fontWeight: '900' },
  statusDefault: { color: colors.muted },
  appliedText: { color: colors.muted, fontSize: 12 },
  interviewText: { color: colors.success, fontSize: 12, fontWeight: '600' },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  refreshing: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
