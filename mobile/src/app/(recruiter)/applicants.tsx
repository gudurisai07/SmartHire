import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import type { Application, ApplicationStatus, Job } from '@/lib/models';
import { Button, Card, Field, LoadingState, Notice, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

const applicationStatuses: ApplicationStatus[] = ['APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'REJECTED', 'SELECTED'];
const localDateTimeTomorrow = () => {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const pad = (part: number) => part.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export default function RecruiterApplicants() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'success' | 'warning'>('success');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const selectedJobIdRef = useRef<number | null>(null);
  const [scheduleApplication, setScheduleApplication] = useState<Application | null>(null);
  const [scheduledAt, setScheduledAt] = useState(localDateTimeTomorrow());
  const [interviewDetails, setInterviewDetails] = useState('');
  const [interviewMessage, setInterviewMessage] = useState('');
  const [scheduleBusy, setScheduleBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const ownedJobs = await apiJson<Job[]>('/api/jobs/mine');
      setJobs(ownedJobs);
      const currentJobId = selectedJobIdRef.current;
      const nextJobId = ownedJobs.some((job) => job.id === currentJobId)
        ? currentJobId
        : ownedJobs[0]?.id ?? null;
      selectedJobIdRef.current = nextJobId;
      setSelectedJobId(nextJobId);
      setApplications(nextJobId
        ? await apiJson<Application[]>(`/api/applications/job/${nextJobId}`)
        : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load applicants.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  async function selectJob(jobId: number) {
    selectedJobIdRef.current = jobId;
    setSelectedJobId(jobId);
    setLoading(true);
    setError('');
    try {
      setApplications(await apiJson<Application[]>(`/api/applications/job/${jobId}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load this job’s applicants.');
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(application: Application, status: ApplicationStatus) {
    setBusyId(application.id);
    setError('');
    setNotice('');
    try {
      const updated = await apiJson<Application>(
        `/api/applications/${application.id}/status?status=${status}`,
        { method: 'PATCH' },
      );
      setApplications((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(`${application.candidateName}'s application is now ${status.replaceAll('_', ' ').toLowerCase()}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update applicant status.');
    } finally {
      setBusyId(null);
    }
  }

  async function scheduleInterview() {
    if (!scheduleApplication) return;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduledAt) || Number.isNaN(new Date(scheduledAt).getTime())) {
      setError('Enter the interview date and time as YYYY-MM-DDTHH:mm.');
      return;
    }
    if (!interviewDetails.trim()) {
      setError('Add the interview format or meeting details.');
      return;
    }
    setScheduleBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await apiJson<{
        application: Application;
        emailSent: boolean;
        emailMessage: string;
      }>(`/api/applications/${scheduleApplication.id}/schedule-interview`, {
        method: 'POST',
        body: JSON.stringify({
          scheduledAt,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          details: interviewDetails.trim(),
          message: interviewMessage.trim() || null,
        }),
      });
      setApplications((current) => current.map((item) =>
        item.id === result.application.id ? result.application : item));
      setNotice(result.emailSent
        ? 'Interview scheduled and invitation email sent.'
        : result.emailMessage || 'Interview scheduled, but the invitation email was not sent.');
      setNoticeTone(result.emailSent ? 'success' : 'warning');
      setScheduleApplication(null);
      setInterviewDetails('');
      setInterviewMessage('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not schedule the interview.');
    } finally {
      setScheduleBusy(false);
    }
  }

  return (
    <Screen title="Applicants" subtitle="Review candidates and update each application status.">
      {error ? <Notice message={error} /> : null}
      {notice ? <Notice message={notice} tone={noticeTone} /> : null}
      {loading && !jobs.length ? <LoadingState label="Loading your applicants…" /> : null}
      {!loading && !jobs.length && !error ? <Card><Text style={styles.empty}>Create a job posting to start receiving applicants.</Text></Card> : null}
      {jobs.length ? (
        <View style={styles.jobPicker}>
          {jobs.map((job) => (
            <Pressable
              key={job.id}
              onPress={() => void selectJob(job.id)}
              style={[styles.jobChip, selectedJobId === job.id && styles.jobChipSelected]}
            >
              <Text style={[styles.jobChipText, selectedJobId === job.id && styles.jobChipTextSelected]}>{job.title}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {loading ? <LoadingState label="Loading applicants…" /> : null}
      {!loading && jobs.length > 0 && !applications.length && !error ? (
        <Card><Text style={styles.empty}>No one has applied to this posting yet. Check back soon.</Text></Card>
      ) : null}
      {applications.map((application) => (
        <Card key={application.id} style={styles.applicant}>
          <View style={styles.applicantHeader}>
            <View style={styles.applicantCopy}>
              <Text style={styles.name}>{application.candidateName}</Text>
              <Text style={styles.email}>{application.candidateEmail}</Text>
            </View>
            <Text style={styles.applied}>{application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : ''}</Text>
          </View>
          {application.candidateLocation ? <Text style={styles.meta}>{application.candidateLocation}</Text> : null}
          {application.candidateSkills ? <Text style={styles.details}><Text style={styles.bold}>Skills: </Text>{application.candidateSkills}</Text> : null}
          {application.candidateExperience ? <Text style={styles.details}><Text style={styles.bold}>Experience: </Text>{application.candidateExperience}</Text> : null}
          {application.coverLetter ? <Text style={styles.cover} numberOfLines={4}>{application.coverLetter}</Text> : null}
          {application.interviewScheduledAt ? (
            <View style={styles.interview}>
              <Text style={styles.interviewTitle}>Interview scheduled</Text>
              <Text style={styles.details}>
                {application.interviewScheduledAt.replace('T', ' ')}
                {application.interviewTimeZone ? ` (${application.interviewTimeZone})` : ''}
              </Text>
              {application.interviewDetails ? <Text style={styles.details}>{application.interviewDetails}</Text> : null}
            </View>
          ) : null}
          {application.status === 'SHORTLISTED' ? (
            <Button
              compact
              variant="secondary"
              title={application.interviewScheduledAt ? 'Reschedule interview' : 'Schedule interview'}
              onPress={() => {
                setScheduleApplication(application);
                setScheduledAt(localDateTimeTomorrow());
                setInterviewDetails(application.interviewDetails || '');
                setError('');
              }}
            />
          ) : null}
          <View style={styles.statusRow}>
            {applicationStatuses.map((status) => (
              <Pressable
                key={status}
                accessibilityRole="button"
                accessibilityState={{ selected: application.status === status, disabled: busyId === application.id }}
                disabled={busyId === application.id || application.status === status}
                onPress={() => void updateStatus(application, status)}
                style={[styles.statusChip, application.status === status && styles.statusChipSelected]}
              >
                <Text style={[styles.statusChipText, application.status === status && styles.statusChipTextSelected]}>
                  {status.replaceAll('_', ' ')}
                </Text>
              </Pressable>
            ))}
          </View>
          {busyId === application.id ? <Button title="Updating…" onPress={() => undefined} loading /> : null}
        </Card>
      ))}
      <Modal visible={Boolean(scheduleApplication)} animationType="slide" onRequestClose={() => setScheduleApplication(null)}>
        <Screen
          title="Schedule interview"
          subtitle={scheduleApplication?.candidateName || 'Choose a time and share the meeting details.'}
          action={<Button compact variant="text" title="Cancel" onPress={() => setScheduleApplication(null)} />}
        >
          {error ? <Notice message={error} /> : null}
          <Card>
            <Text style={styles.scheduleHint}>
              Use your local date and time in YYYY-MM-DDTHH:mm format. The device time zone will be included in the invitation.
            </Text>
            <Field label="Date and time *" onChangeText={setScheduledAt} placeholder="2026-12-09T14:30" value={scheduledAt} />
            <Field label="Meeting details *" multiline onChangeText={setInterviewDetails} placeholder="Video call link, location, and interview format" value={interviewDetails} />
            <Field label="Message to candidate (optional)" multiline onChangeText={setInterviewMessage} placeholder="Add a note for the candidate" value={interviewMessage} />
          </Card>
          <Button title="Schedule and send invitation" onPress={() => void scheduleInterview()} loading={scheduleBusy} />
        </Screen>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  jobPicker: { gap: 7 },
  jobChip: { paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: colors.paper },
  jobChipSelected: { borderColor: colors.green, backgroundColor: colors.limeSoft },
  jobChipText: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  jobChipTextSelected: { color: colors.green },
  applicant: { gap: 9 },
  applicantHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  applicantCopy: { flex: 1, gap: 3 },
  name: { color: colors.midnight, fontSize: 16, fontWeight: '900' },
  email: { color: colors.green, fontSize: 12 },
  applied: { color: colors.muted, fontSize: 10 },
  meta: { color: colors.muted, fontSize: 12 },
  details: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  bold: { fontWeight: '800' },
  cover: { padding: 10, borderRadius: 10, backgroundColor: colors.background, color: colors.ink, fontSize: 12, lineHeight: 18 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 2 },
  statusChip: { paddingHorizontal: 8, paddingVertical: 7, borderWidth: 1, borderColor: colors.line, borderRadius: 10 },
  statusChipSelected: { borderColor: colors.green, backgroundColor: colors.limeSoft },
  statusChipText: { color: colors.muted, fontSize: 9, fontWeight: '800' },
  statusChipTextSelected: { color: colors.green },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  interview: { gap: 5, padding: 11, borderRadius: 11, backgroundColor: colors.successSoft },
  interviewTitle: { color: colors.success, fontSize: 12, fontWeight: '900' },
  scheduleHint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
});
