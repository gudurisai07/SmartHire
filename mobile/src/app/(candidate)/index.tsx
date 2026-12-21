import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Linking, Pressable, Text, StyleSheet, View } from 'react-native';
import { apiJson } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { colors } from '@/constants/theme';
import type { Application, CandidateEducation, CandidateProfile, CandidateProject, CandidateStats } from '@/lib/models';

const EDUCATION_LABELS: Record<CandidateEducation['level'], string> = {
  TENTH: '10th / SSC',
  INTERMEDIATE: 'Intermediate / 12th',
  DIPLOMA: 'Diploma / ITI',
  DEGREE: 'Degree',
  BTECH: 'B.Tech',
  MCA: 'MCA',
  MBA: 'MBA',
  UNDERGRADUATE: 'Undergraduate (Other)',
  POSTGRADUATE: 'Postgraduate (Other)',
  DOCTORATE: 'Doctorate',
  OTHER: 'Other qualification',
};

export default function CandidateHome() {
  const { session, logout } = useAuth();
  const [stats, setStats] = useState<CandidateStats | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [projects, setProjects] = useState<CandidateProject[]>([]);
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
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load profile details.');
      });
    apiJson<CandidateProject[]>('/api/candidates/projects')
      .then((savedProjects) => {
        if (active) setProjects(savedProjects);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load your projects.');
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
  const dashboardSkills = (profile?.skills || '')
    .split(/[,;\n|]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
  const dashboardEducation: { key: string; title: string; detail: string }[] = [...(profile?.educationHistory || [])]
    .filter((entry) => entry.qualification?.trim() || entry.institution?.trim() || entry.graduationYear)
    .sort((left, right) => Object.keys(EDUCATION_LABELS).indexOf(left.level) - Object.keys(EDUCATION_LABELS).indexOf(right.level))
    .map((entry) => ({
      key: entry.level,
      title: entry.course || entry.qualification || EDUCATION_LABELS[entry.level],
      detail: [
        entry.specialization,
        entry.institution,
        entry.startYear && entry.endYear ? `${entry.startYear} – ${entry.endYear}` : entry.endYear || entry.graduationYear,
      ].filter(Boolean).join(' · ') || EDUCATION_LABELS[entry.level],
    }));
  if (!dashboardEducation.length && profile?.education) {
    dashboardEducation.push({
      key: 'legacy',
      title: profile.education,
      detail: profile.graduationYear ? `Graduated ${profile.graduationYear}` : 'Highest qualification',
    });
  }
  const dashboardExperience = (profile?.experience || '').trim();
  const dashboardHasResumeDetails = Boolean(
    profile?.phone || profile?.location || profile?.experienceYears != null
    || profile?.professionalSummary || dashboardSkills.length || dashboardEducation.length || dashboardExperience,
  );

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
          <Button compact variant="text" title="Settings" icon="gear" onPress={() => router.push('/settings')} />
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
      {profile ? (
        <Card style={styles.resumeInsights}>
          <View style={styles.resumeInsightsHeading}>
            <View style={styles.resumeInsightsTitle}>
              <Text style={styles.profileEyebrow}>RESUME & PROFILE DETAILS</Text>
              <Text style={styles.profileTitle}>Your extracted information</Text>
            </View>
            <View style={styles.resumeScore}>
              <Text style={styles.resumeScoreLabel}>Resume score</Text>
              <Text style={styles.resumeScoreValue}>
                {profile.resumePath
                  ? stats?.resumeAnalysisScore ? `${stats.resumeAnalysisScore}/100` : 'Pending'
                  : 'No resume'}
              </Text>
            </View>
          </View>
          {dashboardHasResumeDetails ? (
            <View style={styles.resumeDetails}>
              {profile.phone || profile.location || profile.experienceYears != null ? (
                <View style={styles.resumeMeta}>
                  {profile.phone ? <View style={styles.resumeMetaItem}><Text style={styles.resumeMetaLabel}>Phone</Text><Text style={styles.resumeMetaValue}>{profile.phone}</Text></View> : null}
                  {profile.location ? <View style={styles.resumeMetaItem}><Text style={styles.resumeMetaLabel}>Location</Text><Text style={styles.resumeMetaValue}>{profile.location}</Text></View> : null}
                  {profile.experienceYears != null ? <View style={styles.resumeMetaItem}><Text style={styles.resumeMetaLabel}>Experience</Text><Text style={styles.resumeMetaValue}>{profile.experienceYears}{profile.experienceYears >= 10 ? '+' : ''} years</Text></View> : null}
                </View>
              ) : null}
              {profile.professionalSummary ? (
                <View style={styles.resumeBlock}>
                  <Text style={styles.resumeBlockTitle}>Professional summary</Text>
                  <Text numberOfLines={3} style={styles.resumeBody}>{profile.professionalSummary}</Text>
                </View>
              ) : null}
              {dashboardSkills.length ? (
                <View style={styles.resumeBlock}>
                  <Text style={styles.resumeBlockTitle}>Skills</Text>
                  <View style={styles.skillPills}>
                    {dashboardSkills.slice(0, 8).map((skill) => <Text key={skill} style={styles.skillPill}>{skill}</Text>)}
                    {dashboardSkills.length > 8 ? <Text style={styles.skillPill}>+{dashboardSkills.length - 8} more</Text> : null}
                  </View>
                </View>
              ) : null}
              {dashboardEducation.length ? (
                <View style={styles.resumeBlock}>
                  <Text style={styles.resumeBlockTitle}>Education</Text>
                  {dashboardEducation.map((entry) => (
                    <View key={entry.key} style={styles.educationRow}>
                      <Text style={styles.educationName}>{entry.title}</Text>
                      <Text style={styles.resumeBody}>{entry.detail}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {dashboardExperience ? (
                <View style={styles.resumeBlock}>
                  <Text style={styles.resumeBlockTitle}>Experience details</Text>
                  <Text numberOfLines={4} style={styles.resumeBody}>{dashboardExperience}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text style={styles.profileHint}>Upload and analyze your resume to see extracted skills, education, and experience here.</Text>
          )}
          <Button compact variant="secondary" title={profile.resumePath ? 'Review resume details' : 'Add resume details'} icon="file-earmark-check" onPress={() => router.push('/(candidate)/profile')} />
        </Card>
      ) : null}
      <SectionTitle>Projects</SectionTitle>
      {projects.length ? projects.slice(0, 3).map((project) => (
        <Card key={project.id} style={styles.projectCard}>
          <View style={styles.projectHeading}>
            <Text style={styles.projectTitle}>{project.title}</Text>
            <Text style={styles.projectStatus}>{project.status === 'FINISHED' ? 'FINISHED' : 'IN PROGRESS'}</Text>
          </View>
          <Text style={styles.projectMeta}>{project.clientName} · {project.taggedAs === 'EDUCATION' ? 'Education' : 'Work'}</Text>
          <Text numberOfLines={3} style={styles.projectDescription}>{project.description}</Text>
          <View style={styles.projectLinks}>
            {project.liveDemoUrl ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(project.liveDemoUrl || '').catch(() => setError('Could not open this live demo.'))}><Text style={styles.projectLink}>Live demo ↗</Text></Pressable> : null}
            {project.githubUrl ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(project.githubUrl || '').catch(() => setError('Could not open this GitHub link.'))}><Text style={styles.projectLink}>GitHub ↗</Text></Pressable> : null}
          </View>
        </Card>
      )) : (
        <Card style={styles.projectEmpty}>
          <Text style={styles.empty}>Add your projects, live demos, and GitHub repositories to your profile.</Text>
        </Card>
      )}
      <Button compact variant="secondary" title={projects.length ? 'Manage projects' : 'Add project'} onPress={() => router.push('/(candidate)/profile')} />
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
          subtitle="Ask SmartHire AI"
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
  resumeInsights: { gap: 13 },
  projectCard: { gap: 9 },
  projectHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  projectTitle: { flex: 1, color: colors.midnight, fontSize: 14, fontWeight: '800' },
  projectStatus: { color: colors.green, fontSize: 9, fontWeight: '900' },
  projectMeta: { color: colors.muted, fontSize: 11 },
  projectDescription: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  projectLinks: { flexDirection: 'row', gap: 14 },
  projectLink: { color: colors.green, fontSize: 12, fontWeight: '800' },
  projectEmpty: { paddingVertical: 15 },
  resumeInsightsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  resumeInsightsTitle: { flex: 1, gap: 4 },
  resumeScore: { alignItems: 'flex-end', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.limeSoft },
  resumeScoreLabel: { color: colors.muted, fontSize: 9, fontWeight: '700' },
  resumeScoreValue: { color: colors.green, fontSize: 12, fontWeight: '900' },
  resumeDetails: { gap: 13 },
  resumeMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resumeMetaItem: { flexGrow: 1, minWidth: '42%', gap: 3, padding: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.background },
  resumeMetaLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  resumeMetaValue: { color: colors.midnight, fontSize: 12, fontWeight: '700' },
  resumeBlock: { gap: 6 },
  resumeBlockTitle: { color: colors.midnight, fontSize: 12, fontWeight: '900' },
  resumeBody: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  skillPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillPill: { overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, backgroundColor: colors.limeSoft, color: colors.green, fontSize: 10, fontWeight: '700' },
  educationRow: { gap: 2, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: colors.line },
  educationName: { color: colors.ink, fontSize: 12, fontWeight: '800' },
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
