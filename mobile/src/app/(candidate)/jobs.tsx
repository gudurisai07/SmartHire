import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import type { ApplicationMethod, Job } from '@/lib/models';
import { Button, Card, Field, LoadingState, Notice, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function CandidateJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [selected, setSelected] = useState<Job | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [hasResume, setHasResume] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const searchRef = useRef({ query: '', location: '' });

  const loadJobs = useCallback(async (title: string, searchLocation: string) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (title.trim()) params.set('title', title.trim());
      if (searchLocation.trim()) params.set('location', searchLocation.trim());
      const suffix = params.size ? `?${params.toString()}` : '';
      const [availableJobs, profile] = await Promise.all([
        apiJson<Job[]>(`/api/jobs${suffix}`),
        apiJson<{ resumePath?: string | null }>('/api/candidates/profile'),
      ]);
      setJobs(availableJobs);
      setHasResume(Boolean(profile.resumePath));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load jobs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadJobs(searchRef.current.query, searchRef.current.location);
  }, [loadJobs]));

  function updateQuery(value: string) {
    searchRef.current.query = value;
    setQuery(value);
  }

  function updateLocation(value: string) {
    searchRef.current.location = value;
    setLocation(value);
  }

  async function apply(method: ApplicationMethod) {
    if (!selected) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiJson('/api/applications/submit', {
        method: 'POST',
        body: JSON.stringify({ jobId: selected.id, method, coverLetter: coverLetter.trim() || null }),
      });
      setNotice(`Application submitted for ${selected.title}.`);
      setSelected(null);
      setCoverLetter('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not submit your application.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Find your next role" subtitle="Explore open opportunities and apply in a few taps.">
      <Card style={styles.searchCard}>
        <Field label="Job title or keyword" onChangeText={updateQuery} onSubmitEditing={() => void loadJobs(query, location)} placeholder="e.g. Product designer" value={query} returnKeyType="search" />
        <Field label="Location" onChangeText={updateLocation} onSubmitEditing={() => void loadJobs(query, location)} placeholder="City or remote" value={location} returnKeyType="search" />
        <Button title="Search jobs" onPress={() => void loadJobs(query, location)} loading={loading} />
      </Card>
      {error ? <Notice message={error} /> : null}
      {notice ? <Notice message={notice} tone="success" /> : null}
      {loading && !jobs.length ? <LoadingState label="Finding open jobs…" /> : null}
      {!loading && !jobs.length && !error ? <Card><Text style={styles.empty}>No matching jobs found. Try a different title or location.</Text></Card> : null}
      {jobs.map((job) => (
        <Card key={job.id} style={styles.jobCard}>
          <View style={styles.jobHeader}>
            <Text style={styles.jobTitle}>{job.title}</Text>
            {job.employmentType ? <Text style={styles.tag}>{job.employmentType.replaceAll('_', ' ')}</Text> : null}
          </View>
          <Text style={styles.company}>{job.companyName || 'SmartHire employer'}</Text>
          <Text style={styles.details}>
            {[job.location, job.salaryRange, job.experience].filter(Boolean).join(' · ') || 'Details available'}
          </Text>
          {job.requiredSkills ? <Text style={styles.skills} numberOfLines={2}>Skills: {job.requiredSkills}</Text> : null}
          <Text style={styles.description} numberOfLines={3}>{job.description}</Text>
          <Button title="View & apply" onPress={() => { setSelected(job); setError(''); setCoverLetter(''); }} />
        </Card>
      ))}
      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Apply to this role</Text>
              <Pressable accessibilityRole="button" onPress={() => setSelected(null)} hitSlop={12}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.modalJob}>{selected?.title}</Text>
            <Text style={styles.company}>{selected?.companyName || 'SmartHire employer'}{selected?.location ? ` · ${selected.location}` : ''}</Text>
            <Field label="Cover letter (optional)" multiline onChangeText={setCoverLetter} placeholder="Share a brief note with the hiring team" value={coverLetter} />
            {hasResume ? (
              <>
                <Button title="Apply with saved resume" onPress={() => void apply('WITH_RESUME')} loading={busy} />
                <Button title="Apply without resume" onPress={() => void apply('MANUAL')} variant="secondary" disabled={busy} />
              </>
            ) : (
              <>
                <Notice message="Add a resume from your profile to apply with one." tone="info" />
                <Button title="Apply now" onPress={() => void apply('MANUAL')} loading={busy} />
              </>
            )}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchCard: { gap: 12 },
  jobCard: { gap: 8 },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  jobTitle: { flex: 1, color: colors.midnight, fontSize: 17, fontWeight: '900' },
  company: { color: colors.green, fontSize: 13, fontWeight: '700' },
  details: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  skills: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  description: { marginTop: 3, color: colors.muted, fontSize: 13, lineHeight: 19 },
  tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.limeSoft, color: colors.green, fontSize: 9, fontWeight: '900' },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16, 24, 39, .48)' },
  modalCard: { gap: 12, padding: 20, paddingBottom: 32, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: colors.midnight, fontSize: 19, fontWeight: '900' },
  close: { color: colors.muted, fontSize: 30, lineHeight: 32 },
  modalJob: { color: colors.midnight, fontSize: 16, fontWeight: '800' },
});
