import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert, Modal, StyleSheet, Text, View } from 'react-native';
import { apiJson } from '@/lib/api';
import type { Job } from '@/lib/models';
import { Button, Card, Field, LoadingState, Notice, Screen } from '@/components/ui';
import { colors } from '@/constants/theme';

type JobForm = {
  title: string;
  description: string;
  requiredSkills: string;
  qualification: string;
  experience: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  applicationDeadline: string;
};

const blankForm: JobForm = {
  title: '', description: '', requiredSkills: '', qualification: '', experience: '',
  location: '', employmentType: '', salaryRange: '', applicationDeadline: '',
};

function jobToForm(job: Job): JobForm {
  return {
    title: job.title,
    description: job.description,
    requiredSkills: job.requiredSkills || '',
    qualification: job.qualification || '',
    experience: job.experience || '',
    location: job.location || '',
    employmentType: job.employmentType || '',
    salaryRange: job.salaryRange || '',
    applicationDeadline: job.applicationDeadline || '',
  };
}

export default function RecruiterJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<JobForm>(blankForm);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      setJobs(await apiJson<Job[]>('/api/jobs/mine'));
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load job postings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadJobs();
  }, [loadJobs]));

  function edit(job?: Job) {
    setSelectedId(job?.id ?? null);
    setForm(job ? jobToForm(job) : blankForm);
    setError('');
    setModalOpen(true);
  }

  function update<K extends keyof JobForm>(key: K, value: JobForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveJob() {
    if (!form.title.trim() || !form.description.trim()) {
      setError('Add a job title and description before saving.');
      return;
    }
    if (form.applicationDeadline && !/^\d{4}-\d{2}-\d{2}$/.test(form.applicationDeadline)) {
      setError('Use YYYY-MM-DD for the application deadline, or leave it blank.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const path = selectedId ? `/api/jobs/${selectedId}` : '/api/jobs';
      await apiJson<Job>(path, {
        method: selectedId ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          applicationDeadline: form.applicationDeadline || null,
        }),
      });
      setModalOpen(false);
      setNotice(selectedId ? 'Job posting updated.' : 'Job posting created.');
      await loadJobs();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this job posting.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(job: Job) {
    setError('');
    try {
      await apiJson<Job>(`/api/jobs/${job.id}/status?active=${!job.active}`, { method: 'PATCH' });
      setNotice(job.active ? 'Job posting closed.' : 'Job posting reopened.');
      await loadJobs();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update this job posting.');
    }
  }

  function confirmDelete(job: Job) {
    Alert.alert('Delete job posting?', `“${job.title}” will be permanently removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteJob(job) },
    ]);
  }

  async function deleteJob(job: Job) {
    setError('');
    try {
      await apiJson<void>(`/api/jobs/${job.id}`, { method: 'DELETE' });
      setNotice('Job posting deleted.');
      await loadJobs();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this job posting.');
    }
  }

  return (
    <Screen
      title="Job postings"
      subtitle="Create openings and keep your listings up to date."
      action={<Button compact title="+ New job" onPress={() => edit()} />}
    >
      {error && !modalOpen ? <Notice message={error} /> : null}
      {notice ? <Notice message={notice} tone="success" /> : null}
      {loading && !jobs.length ? <LoadingState label="Loading your job postings…" /> : null}
      {!loading && !jobs.length && !error ? <Card><Text style={styles.empty}>No postings yet. Create a job to begin receiving applications.</Text></Card> : null}
      {jobs.map((job) => (
        <Card key={job.id} style={styles.jobCard}>
          <View style={styles.jobTop}>
            <Text style={styles.title}>{job.title}</Text>
            <Text style={[styles.status, job.active ? styles.active : styles.inactive]}>{job.active ? 'ACTIVE' : 'CLOSED'}</Text>
          </View>
          <Text style={styles.meta}>{[job.location, job.employmentType, job.salaryRange].filter(Boolean).join(' · ') || 'No job details'}</Text>
          {job.requiredSkills ? <Text style={styles.skills} numberOfLines={2}>Skills: {job.requiredSkills}</Text> : null}
          <Text style={styles.description} numberOfLines={3}>{job.description}</Text>
          <View style={styles.actions}>
            <Button compact variant="secondary" title="Edit" onPress={() => edit(job)} />
            <Button compact variant="text" title={job.active ? 'Close' : 'Reopen'} onPress={() => void toggleActive(job)} />
            <Button compact variant="danger" title="Delete" onPress={() => confirmDelete(job)} />
          </View>
        </Card>
      ))}
      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Screen
          title={selectedId ? 'Edit job' : 'Create a job'}
          subtitle="Add the details candidates need to decide if this role fits."
          action={<Button compact variant="text" title="Cancel" onPress={() => setModalOpen(false)} />}
        >
          {error ? <Notice message={error} /> : null}
          <Card>
            <Field label="Job title *" onChangeText={(value) => update('title', value)} placeholder="e.g. Frontend engineer" value={form.title} />
            <Field label="Description *" multiline onChangeText={(value) => update('description', value)} placeholder="Responsibilities and role details" value={form.description} />
            <Field label="Required skills" multiline onChangeText={(value) => update('requiredSkills', value)} placeholder="React, TypeScript, accessibility" value={form.requiredSkills} />
            <Field label="Qualifications" onChangeText={(value) => update('qualification', value)} placeholder="Degree or equivalent experience" value={form.qualification} />
            <Field label="Experience" onChangeText={(value) => update('experience', value)} placeholder="e.g. 3+ years" value={form.experience} />
            <Field label="Location" onChangeText={(value) => update('location', value)} placeholder="City, remote, or hybrid" value={form.location} />
            <Field label="Employment type" onChangeText={(value) => update('employmentType', value)} placeholder="Full-time, contract…" value={form.employmentType} />
            <Field label="Salary range" onChangeText={(value) => update('salaryRange', value)} placeholder="Optional" value={form.salaryRange} />
            <Field label="Application deadline" onChangeText={(value) => update('applicationDeadline', value)} placeholder="YYYY-MM-DD" value={form.applicationDeadline} />
          </Card>
          <Button title={selectedId ? 'Save changes' : 'Publish job'} onPress={() => void saveJob()} loading={saving} />
        </Screen>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  jobCard: { gap: 8 },
  jobTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, color: colors.midnight, fontSize: 16, fontWeight: '900' },
  status: { fontSize: 9, fontWeight: '900' },
  active: { color: colors.success },
  inactive: { color: colors.muted },
  meta: { color: colors.muted, fontSize: 12 },
  skills: { color: colors.ink, fontSize: 12 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 3 },
  empty: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
