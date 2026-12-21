import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { getDocumentAsync } from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Alert, Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { apiFetch, apiJson, responseErrorMessage } from '@/lib/api';
import type { CandidateEducation, CandidateProfile, CandidateProject, EducationLevel } from '@/lib/models';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, ChoiceField, Field, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { PhoneField } from '@/components/PhoneField';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { colors } from '@/constants/theme';

type ResumeAnalysis = {
  profileSkills?: string;
  resumeQualityScore?: number;
  atsScore?: number;
  score?: number;
  technicalSkills?: string[] | Record<string, string[]>;
  phone?: string;
  location?: string;
  educationHistory?: CandidateEducation[];
  workExperience?: string[];
  experienceYears?: number | string;
  professionalSummary?: string;
  strengths?: string[];
  weaknesses?: string[];
  recommendedImprovements?: string[];
  improvements?: string[];
};

const emptyProfile: CandidateProfile = {
  name: '', email: '', phone: '', location: '', education: '', graduationYear: null, experienceYears: null,
  skills: '', experience: '', professionalSummary: '', educationHistory: [], resumePath: null,
  photoPath: null, resumeFileName: null, latitude: null, longitude: null,
};

const GRADUATION_YEAR_OPTIONS = [
  { label: 'Not specified', value: '' },
  ...Array.from({ length: 81 }, (_, index) => {
    const year = new Date().getFullYear() - index;
    return { label: String(year), value: String(year) };
  }),
];
const EXPERIENCE_YEAR_OPTIONS = [
  { label: 'Not specified', value: '' },
  ...Array.from({ length: 10 }, (_, years) => ({
    label: `${years} ${years === 1 ? 'year' : 'years'}`,
    value: String(years),
  })),
  { label: '10+ years', value: '10' },
];
const EDUCATION_LEVELS: { level: EducationLevel; label: string }[] = [
  { level: 'TENTH', label: '10th / SSC' },
  { level: 'INTERMEDIATE', label: 'Intermediate / 12th' },
  { level: 'DIPLOMA', label: 'Diploma / ITI' },
  { level: 'DEGREE', label: 'Degree' },
  { level: 'BTECH', label: 'B.Tech' },
  { level: 'MCA', label: 'MCA' },
  { level: 'MBA', label: 'MBA' },
  { level: 'UNDERGRADUATE', label: 'Undergraduate (Other)' },
  { level: 'POSTGRADUATE', label: 'Postgraduate (Other)' },
  { level: 'DOCTORATE', label: 'Doctorate' },
  { level: 'OTHER', label: 'Other qualification' },
];
const EDUCATION_COURSES: Record<EducationLevel, string[]> = {
  TENTH: ['SSC', 'CBSE 10th', 'ICSE 10th', 'Other'],
  INTERMEDIATE: ['MPC', 'BiPC', 'CEC', 'MEC', 'HEC', '12th / PUC', 'Other'],
  DIPLOMA: ['Diploma', 'Polytechnic', 'ITI', 'Other'],
  DEGREE: ['B.A.', 'B.Com', 'B.Sc', 'BCA', 'BBA', 'Other'],
  BTECH: ['B.Tech', 'B.E.', 'Other'],
  MCA: ['MCA'],
  MBA: ['MBA'],
  UNDERGRADUATE: ['Bachelor’s degree', 'Other'],
  POSTGRADUATE: ['M.A.', 'M.Com', 'M.Sc', 'M.Tech', 'M.E.', 'Master’s degree', 'Other'],
  DOCTORATE: ['Ph.D.', 'Other'],
  OTHER: ['Other'],
};
const COURSE_TYPES = [
  { label: 'Full time', value: 'FULL_TIME' },
  { label: 'Part time', value: 'PART_TIME' },
  { label: 'Correspondence/Distance learning', value: 'DISTANCE' },
] as const;
const GRADING_SYSTEMS = [
  { label: 'Percentage', value: 'PERCENTAGE' },
  { label: 'CGPA', value: 'CGPA' },
  { label: 'GPA', value: 'GPA' },
  { label: 'Grades', value: 'GRADES' },
  { label: 'Other', value: 'OTHER' },
] as const;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function projectMonthLabel(value: string | null) {
  if (!value) return '';
  const [year, month] = value.split('-');
  return `${MONTH_NAMES[Number(month) - 1] || month} ${year}`;
}

async function uploadAsset(uri: string, name: string, type: string, endpoint: string) {
  const form = new FormData();
  if (Platform.OS === 'web') {
    const fileResponse = await fetch(uri);
    if (!fileResponse.ok) throw new Error('Could not read the selected file. Please choose it again.');
    const blob = await fileResponse.blob();
    form.append('file', blob.slice(0, blob.size, type), name);
  } else {
    const nativeForm = form as FormData & {
      append(field: string, file: { uri: string; name: string; type: string }): void;
    };
    nativeForm.append('file', { uri, name, type });
  }
  return apiFetch(endpoint, { method: 'POST', body: form });
}

export default function CandidateProfileScreen() {
  const { session, logout } = useAuth();
  const [profile, setProfile] = useState<CandidateProfile>(emptyProfile);
  const [projects, setProjects] = useState<CandidateProject[]>([]);
  const [projectForm, setProjectForm] = useState({
    title: '', taggedAs: 'WORK' as CandidateProject['taggedAs'], clientName: '',
    status: 'IN_PROGRESS' as CandidateProject['status'], startDate: '', endDate: '',
    description: '', liveDemoUrl: '', githubUrl: '',
  });
  const [projectEditingId, setProjectEditingId] = useState<number | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectSaving, setProjectSaving] = useState(false);
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<number>>(() => new Set());
  const [educationForm, setEducationForm] = useState({
    level: 'TENTH' as EducationLevel, institution: '', course: '',
    specialization: '', courseType: 'FULL_TIME' as CandidateEducation['courseType'],
    startYear: '', endYear: '', gradingSystem: '',
  });
  const [educationModalOpen, setEducationModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const reportPhotoError = useCallback((message: string) => setError(message), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timeoutId);
  }, [notice]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const [loaded, savedProjects] = await Promise.all([
        apiJson<CandidateProfile>('/api/candidates/profile'),
        apiJson<CandidateProject[]>('/api/candidates/projects'),
      ]);
      setProfile({
        ...loaded,
        educationHistory: loaded.educationHistory || [],
      });
      setProjects(savedProjects);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadProfile();
  }, [loadProfile]));

  function update<K extends keyof CandidateProfile>(key: K, value: CandidateProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function openEducationEditor(entry?: CandidateEducation) {
    setEducationForm({
      level: entry?.level || 'TENTH',
      institution: entry?.institution || '',
      course: entry?.course || entry?.qualification || '',
      specialization: entry?.specialization || '',
      courseType: entry?.courseType || 'FULL_TIME',
      startYear: entry?.startYear?.toString() || '',
      endYear: (entry?.endYear ?? entry?.graduationYear)?.toString() || '',
      gradingSystem: entry?.gradingSystem || '',
    });
    setEducationModalOpen(true);
    setError('');
  }

  async function saveEducationEntry() {
    const course = educationForm.course.trim();
    const specialization = educationForm.specialization.trim();
    const updated: CandidateEducation = {
      level: educationForm.level,
      qualification: course || null,
      institution: educationForm.institution.trim() || null,
      course,
      specialization: specialization || null,
      courseType: educationForm.courseType || null,
      startYear: educationForm.startYear ? Number(educationForm.startYear) : null,
      endYear: educationForm.endYear ? Number(educationForm.endYear) : null,
      graduationYear: educationForm.endYear ? Number(educationForm.endYear) : null,
      gradingSystem: GRADING_SYSTEMS.find((item) => item.value === educationForm.gradingSystem)?.value || null,
    };
    if (!updated.institution || !updated.course) {
      setError('Add a university or institute and choose a course.');
      return;
    }
    if (updated.startYear && updated.endYear && updated.endYear < updated.startYear) {
      setError('The course end year must be on or after the starting year.');
      return;
    }
    const educationHistory = [
      ...(profile.educationHistory || []).filter((entry) => entry.level !== updated.level),
      updated,
    ];
    const saved = await saveProfile({ ...profile, educationHistory }, 'Education saved successfully.');
    if (saved) setEducationModalOpen(false);
  }

  function openProjectEditor(project?: CandidateProject) {
    setProjectEditingId(project?.id ?? null);
    setProjectForm(project ? {
      title: project.title,
      taggedAs: project.taggedAs,
      clientName: project.clientName,
      status: project.status,
      startDate: project.startDate || '',
      endDate: project.endDate || '',
      description: project.description,
      liveDemoUrl: project.liveDemoUrl || '',
      githubUrl: project.githubUrl || '',
    } : {
      title: '', taggedAs: 'WORK', clientName: '', status: 'IN_PROGRESS',
      startDate: '', endDate: '', description: '', liveDemoUrl: '', githubUrl: '',
    });
    setProjectModalOpen(true);
    setError('');
  }

  async function saveProject() {
    if (!projectForm.title.trim() || !projectForm.clientName.trim() || !projectForm.description.trim()) {
      setError('Add a project title, client, and project details.');
      return;
    }
    if (projectForm.startDate && !/^\d{4}-(0[1-9]|1[0-2])$/.test(projectForm.startDate)) {
      setError('Use YYYY-MM for the project start date.');
      return;
    }
    if (projectForm.endDate && !/^\d{4}-(0[1-9]|1[0-2])$/.test(projectForm.endDate)) {
      setError('Use YYYY-MM for the project end date.');
      return;
    }
    if (projectForm.startDate && projectForm.endDate && projectForm.endDate < projectForm.startDate) {
      setError('The project end date must be on or after the start date.');
      return;
    }
    for (const [label, value] of [['Live demo', projectForm.liveDemoUrl], ['GitHub', projectForm.githubUrl]]) {
      if (!value) continue;
      try {
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error();
      } catch {
        setError(`${label} link must be a valid http or https URL.`);
        return;
      }
    }

    setProjectSaving(true);
    setError('');
    try {
      const saved = await apiJson<CandidateProject>(
        projectEditingId ? `/api/candidates/projects/${projectEditingId}` : '/api/candidates/projects',
        {
          method: projectEditingId ? 'PUT' : 'POST',
          body: JSON.stringify({
            ...projectForm,
            title: projectForm.title.trim(),
            clientName: projectForm.clientName.trim(),
            description: projectForm.description.trim(),
            startDate: projectForm.startDate || null,
            endDate: projectForm.endDate || null,
            liveDemoUrl: projectForm.liveDemoUrl.trim() || null,
            githubUrl: projectForm.githubUrl.trim() || null,
          }),
        },
      );
      setProjects((current) => projectEditingId
        ? current.map((project) => project.id === saved.id ? saved : project)
        : [saved, ...current]);
      setProjectModalOpen(false);
      setProjectEditingId(null);
      setNotice(projectEditingId ? 'Project updated.' : 'Project added to your profile.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this project.');
    } finally {
      setProjectSaving(false);
    }
  }

  function confirmDeleteProject(project: CandidateProject) {
    Alert.alert('Delete project?', `“${project.title}” will be removed from your profile.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void apiJson<void>(`/api/candidates/projects/${project.id}`, { method: 'DELETE' })
            .then(() => {
              setProjects((current) => current.filter((entry) => entry.id !== project.id));
              setProjectModalOpen(false);
              setProjectEditingId(null);
              setNotice('Project deleted.');
            })
            .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not delete this project.'));
        },
      },
    ]);
  }

  async function openProjectLink(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      setError('Could not open this project link on your device.');
    }
  }

  function toggleProjectDescription(projectId: number) {
    setExpandedProjectIds((current) => {
      const next = new Set(current);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  }

  async function saveProfile(nextProfile: CandidateProfile = profile, successMessage = 'Your profile has been saved.') {
    if (!nextProfile.name.trim()) {
      setError('Enter your name before saving.');
      return false;
    }
    if (nextProfile.phone && !isValidPhoneNumber(nextProfile.phone)) {
      setError('Enter a valid phone number using the selected country code.');
      return false;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await apiJson<CandidateProfile>('/api/candidates/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...nextProfile,
          name: nextProfile.name.trim(),
          educationHistory: nextProfile.educationHistory || [],
          phone: nextProfile.phone || null,
          graduationYear: nextProfile.graduationYear ? Number(nextProfile.graduationYear) : null,
          experienceYears: nextProfile.experienceYears == null ? null : Number(nextProfile.experienceYears),
        }),
      });
      setProfile({ ...saved, educationHistory: saved.educationHistory || [] });
      setNotice(successMessage);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your profile.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function getCurrentLocation() {
    setLocationLoading(true);
    setError('');
    setNotice('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        throw new Error('Allow location access to use your current location.');
      }
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = current.coords;
      let location = '';
      if (Platform.OS === 'web') {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
        );
        if (!response.ok) throw new Error('Could not find the address for your current location.');
        const place = await response.json() as { address?: Record<string, string> };
        const address = place.address || {};
        location = [
          address.city || address.town || address.village || address.county,
          address.state,
          address.country,
        ].filter(Boolean).join(', ');
      } else {
        const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
        location = [
          address?.city || address?.subregion || address?.district,
          address?.region,
          address?.country,
        ].filter(Boolean).join(', ');
      }
      if (!location) {
        throw new Error('Could not identify your city. Enter it manually and save the location pin.');
      }
      setProfile((current) => ({ ...current, location, latitude, longitude }));
      setNotice('Current location added. Save your profile to keep it.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not get your current location.');
    } finally {
      setLocationLoading(false);
    }
  }

  async function selectPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setError('Choose a photo under 5 MB.');
      return;
    }
    const type = asset.mimeType || 'image/jpeg';
    if (type !== 'image/jpeg' && type !== 'image/png') {
      setError('Choose a JPEG or PNG image.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const response = await uploadAsset(asset.uri, asset.fileName || 'profile-photo.jpg', type, '/api/candidates/photo');
      if (!response.ok) throw new Error(await responseErrorMessage(response));
      setProfile(await response.json() as CandidateProfile);
      setNotice('Your profile photo was uploaded.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload the photo.');
    } finally {
      setUploading(false);
    }
  }

  async function selectResume() {
    const result = await getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset) return;
    if (asset.size && asset.size > 10 * 1024 * 1024) {
      setError('Choose a PDF under 10 MB.');
      return;
    }
    if (asset.mimeType && asset.mimeType !== 'application/pdf' && !asset.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF resumes are accepted.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const response = await uploadAsset(asset.uri, asset.name || 'resume.pdf', 'application/pdf', '/api/candidates/resume');
      if (!response.ok) throw new Error(await responseErrorMessage(response));
      setProfile(await response.json() as CandidateProfile);
      setAnalysis(null);
      setNotice('Resume uploaded. Analyze it to fill missing profile details.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload the resume.');
    } finally {
      setUploading(false);
    }
  }

  async function analyzeResume() {
    setAnalyzing(true);
    setError('');
    setNotice('');
    try {
      const result = await apiJson<ResumeAnalysis>('/api/ai/resume/analyze', { method: 'POST' });
      setAnalysis(result);
      if (typeof result.profileSkills === 'string') update('skills', result.profileSkills);
      try {
        const refreshed = await apiJson<CandidateProfile>('/api/candidates/profile');
        setProfile({ ...refreshed, educationHistory: refreshed.educationHistory || [] });
        setNotice('Resume analyzed. Missing profile details were added; review them below.');
      } catch (refreshError) {
        setNotice(`Resume analysis is ready, but profile details could not refresh: ${refreshError instanceof Error ? refreshError.message : 'Try reopening your profile.'}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not analyze your resume.');
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) return <LoadingState label="Loading your profile…" />;

  return (
    <View style={styles.page}>
      <Screen
        title="Your profile"
        subtitle="Keep your details current so employers can get to know you."
        action={
          <View style={styles.headerActions}>
            <Button compact variant="text" title="Settings" icon="gear" onPress={() => router.push('/settings')} />
            <Button compact variant="text" title="Sign out" onPress={() => void logout()} />
          </View>
        }
      >
      {error ? <Notice message={error} /> : null}
      <Card>
        <SectionTitle>Personal details</SectionTitle>
        <Field label="Full name" autoComplete="name" onChangeText={(value) => update('name', value)} value={profile.name} />
        <Field label="Account email" editable={false} value={profile.email || session?.email || ''} />
        <PhoneField value={profile.phone || ''} onChange={(value) => update('phone', value)} />
        <Field label="Location" onChangeText={(value) => update('location', value)} placeholder="City, country" value={profile.location || ''} />
        <Button
          compact
          title={locationLoading ? 'Finding location…' : 'Use my current location'}
          variant="secondary"
          onPress={() => void getCurrentLocation()}
          loading={locationLoading}
        />
      </Card>
      <Card>
        <SectionTitle>Career details</SectionTitle>
        <View style={styles.educationHeading}>
          <View style={styles.educationHeadingCopy}>
            <Text style={styles.educationHeadingTitle}>Education</Text>
            <Text style={styles.educationHint}>Keep each qualification as a clear profile card.</Text>
          </View>
          <Button compact variant="secondary" title="Add education" onPress={() => openEducationEditor()} />
        </View>
        {profile.resumePath ? (
          <Button
            compact
            variant="secondary"
            title={analyzing ? 'Analyzing resume…' : 'Fill from resume'}
            onPress={() => void analyzeResume()}
            loading={analyzing}
            disabled={uploading}
          />
        ) : null}
        {profile.educationHistory?.length ? profile.educationHistory.map((entry) => (
          <View key={entry.level} style={styles.educationCard}>
            <View style={styles.educationCardCopy}>
              <Text style={styles.educationCardLevel}>{EDUCATION_LEVELS.find((item) => item.level === entry.level)?.label || 'Qualification'}</Text>
              <Text style={styles.educationCardTitle}>{entry.course || entry.qualification || 'Qualification'}</Text>
              <Text style={styles.educationCardMeta}>{[
                entry.specialization,
                entry.institution,
                entry.startYear && entry.endYear ? `${entry.startYear} – ${entry.endYear}` : entry.endYear || entry.graduationYear,
              ].filter(Boolean).join(' · ') || 'Institution or year not added'}</Text>
            </View>
            <Button compact variant="text" title="Edit" onPress={() => openEducationEditor(entry)} />
          </View>
        )) : <Text style={styles.educationHint}>No education added yet. Add your qualifications or fill them from your resume.</Text>}
        <ChoiceField
          label="Years of experience"
          options={EXPERIENCE_YEAR_OPTIONS}
          onChange={(value) => update('experienceYears', value ? Number(value) : null)}
          value={profile.experienceYears?.toString() || ''}
        />
        <Field label="Skills" multiline onChangeText={(value) => update('skills', value)} placeholder="Java, React, communication…" value={profile.skills || ''} />
        <View style={styles.aiField}>
          <View style={styles.aiFieldHeader}>
            <Text style={styles.aiFieldLabel}>Experience details</Text>
            {analysis?.workExperience?.length ? <Button compact variant="text" title="Use resume details" onPress={() => update('experience', analysis.workExperience?.join('\n') || '')} /> : null}
          </View>
          <TextInput
            accessibilityLabel="Experience details"
            multiline
            onChangeText={(value) => update('experience', value)}
            placeholder="Summarize your work experience"
            placeholderTextColor={colors.muted}
            style={styles.aiTextInput}
            textAlignVertical="top"
            value={profile.experience || ''}
          />
        </View>
        <View style={styles.aiField}>
          <View style={styles.aiFieldHeader}>
            <Text style={styles.aiFieldLabel}>Professional summary</Text>
            {analysis?.professionalSummary ? <Button compact variant="text" title="Use AI summary" onPress={() => update('professionalSummary', analysis.professionalSummary || '')} /> : null}
          </View>
          <TextInput
            accessibilityLabel="Professional summary"
            multiline
            onChangeText={(value) => update('professionalSummary', value)}
            placeholder="A short introduction about your career"
            placeholderTextColor={colors.muted}
            style={styles.aiTextInput}
            textAlignVertical="top"
            value={profile.professionalSummary || ''}
          />
        </View>
      </Card>
      <Card style={styles.projectsCard}>
        <View style={styles.projectHeading}>
          <View style={styles.projectHeadingCopy}>
            <SectionTitle>Projects</SectionTitle>
            <Text style={styles.educationHint}>Showcase work and link employers to your live demo or source.</Text>
          </View>
          <Button compact title="Add project" onPress={() => openProjectEditor()} />
        </View>
        {projects.length ? projects.map((project) => {
          const expanded = expandedProjectIds.has(project.id);
          const description = project.description || '';
          const shownDescription = description.length > 200 && !expanded ? `${description.slice(0, 200).trimEnd()}…` : description;
          const period = [projectMonthLabel(project.startDate), projectMonthLabel(project.endDate) || (project.status === 'IN_PROGRESS' ? 'Present' : '')].filter(Boolean).join(' – ');
          return (
            <View key={project.id} style={styles.projectCard}>
              <View style={styles.projectCardHeading}>
                <View style={styles.projectCardCopy}>
                  <Text style={styles.projectTitle}>{project.title}</Text>
                  <Text style={styles.projectMeta}>{project.clientName} · {project.taggedAs === 'EDUCATION' ? 'Education' : 'Work'} · {project.status === 'FINISHED' ? 'Finished' : 'In progress'}</Text>
                </View>
                <Button compact variant="text" title="Edit" onPress={() => openProjectEditor(project)} />
              </View>
              <Text style={styles.projectMeta}>{period || 'Dates not specified'}</Text>
              <Text style={styles.projectDescription}>{shownDescription}</Text>
              {description.length > 200 ? <Button compact variant="text" title={expanded ? 'Read less' : 'Read more'} onPress={() => toggleProjectDescription(project.id)} /> : null}
              <View style={styles.projectLinks}>
                {project.liveDemoUrl ? <Button compact variant="secondary" title="Live demo" onPress={() => void openProjectLink(project.liveDemoUrl || '')} /> : null}
                {project.githubUrl ? <Button compact variant="secondary" title="GitHub" onPress={() => void openProjectLink(project.githubUrl || '')} /> : null}
              </View>
            </View>
          );
        }) : <Text style={styles.educationHint}>No projects yet. Add one with a live demo or GitHub link.</Text>}
      </Card>
      <Card>
        <SectionTitle>Profile documents</SectionTitle>
        <View style={styles.uploadRow}>
          <ProfileAvatar
            name={profile.name || session?.name || 'Candidate'}
            onLoadError={reportPhotoError}
            photoEndpoint="/api/candidates/photo"
            photoPath={profile.photoPath}
            size={56}
          />
          <View style={styles.uploadText}>
            <Text style={styles.uploadTitle}>Profile photo</Text>
            <Text style={styles.uploadHint}>{profile.photoPath ? 'A photo is saved to your profile.' : 'JPEG or PNG · up to 5 MB'}</Text>
          </View>
          <Button compact title={profile.photoPath ? 'Replace' : 'Upload'} onPress={() => void selectPhoto()} loading={uploading} />
        </View>
        <View style={styles.uploadRow}>
          <View style={styles.uploadText}>
            <Text style={styles.uploadTitle}>Resume</Text>
            <Text style={styles.uploadHint}>{profile.resumeFileName || (profile.resumePath ? 'PDF resume saved' : 'PDF · up to 10 MB')}</Text>
          </View>
          <Button compact variant="secondary" title={profile.resumePath ? 'Replace' : 'Upload'} onPress={() => void selectResume()} loading={uploading} />
        </View>
      </Card>
      <Card>
        <SectionTitle>Resume insights</SectionTitle>
        <Text style={styles.uploadHint}>
          Get AI feedback on ATS readiness, skills, strengths, and ways to improve your resume.
        </Text>
        <Button
          title={analysis ? 'Refresh resume analysis' : 'Analyze my resume'}
          onPress={() => void analyzeResume()}
          loading={analyzing}
          disabled={!profile.resumePath || uploading}
        />
        {!profile.resumePath ? <Text style={styles.uploadHint}>Upload a PDF resume to enable analysis.</Text> : null}
        {analysis ? <ResumeAnalysisCard analysis={analysis} /> : null}
      </Card>
      <Button title="Save profile" onPress={() => void saveProfile()} loading={saving} />
      <Modal visible={educationModalOpen} animationType="slide" onRequestClose={() => setEducationModalOpen(false)}>
        <Screen
          title="Education"
          subtitle="Details like course, university, and specialization help recruiters understand your background."
          action={<Button compact variant="text" title="Cancel" onPress={() => setEducationModalOpen(false)} />}
        >
          {error ? <Notice message={error} /> : null}
          <Card>
            <ChoiceField
              label="Education *"
              options={EDUCATION_LEVELS.map(({ level, label }) => ({ label, value: level }))}
              onChange={(value) => setEducationForm({ ...educationForm, level: value as EducationLevel, course: '' })}
              value={educationForm.level}
            />
            <Field label="University/Institute *" onChangeText={(value) => setEducationForm({ ...educationForm, institution: value })} placeholder="Enter university or institute" value={educationForm.institution} />
            <ChoiceField
              label="Course *"
              options={[
                { label: 'Select course', value: '' },
                ...(educationForm.course && !EDUCATION_COURSES[educationForm.level].includes(educationForm.course)
                  ? [{ label: educationForm.course, value: educationForm.course }]
                  : []),
                ...EDUCATION_COURSES[educationForm.level].map((course) => ({ label: course, value: course })),
              ]}
              onChange={(value) => setEducationForm({ ...educationForm, course: value })}
              value={educationForm.course}
            />
            <Field label="Specialization" onChangeText={(value) => setEducationForm({ ...educationForm, specialization: value })} placeholder="Enter specialization" value={educationForm.specialization} />
            <View style={styles.educationCourseType}>
              <Text style={styles.educationFieldLabel}>Course type *</Text>
              <View style={styles.educationRadioRow}>
                {COURSE_TYPES.map((option) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: educationForm.courseType === option.value }}
                    key={option.value}
                    onPress={() => setEducationForm({ ...educationForm, courseType: option.value })}
                    style={styles.educationRadioOption}
                  >
                    <View style={[styles.educationRadio, educationForm.courseType === option.value && styles.educationRadioSelected]}>
                      {educationForm.courseType === option.value ? <View style={styles.educationRadioDot} /> : null}
                    </View>
                    <Text style={styles.educationRadioText}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.educationYearRow}>
              <View style={styles.educationYearField}>
                <ChoiceField label="Starting year" options={[{ label: 'Starting year', value: '' }, ...GRADUATION_YEAR_OPTIONS.filter((option) => option.value)]} onChange={(value) => setEducationForm({ ...educationForm, startYear: value })} value={educationForm.startYear} />
              </View>
              <Text style={styles.educationYearSeparator}>To</Text>
              <View style={styles.educationYearField}>
                <ChoiceField label="Ending year" options={[{ label: 'Ending year', value: '' }, ...GRADUATION_YEAR_OPTIONS.filter((option) => option.value)]} onChange={(value) => setEducationForm({ ...educationForm, endYear: value })} value={educationForm.endYear} />
              </View>
            </View>
            <ChoiceField
              label="Grading system"
              options={[{ label: 'Select grading system', value: '' }, ...GRADING_SYSTEMS]}
              onChange={(value) => setEducationForm({ ...educationForm, gradingSystem: value })}
              value={educationForm.gradingSystem}
            />
          </Card>
          <Button title="Save" onPress={() => void saveEducationEntry()} loading={saving} />
        </Screen>
      </Modal>
      <Modal visible={projectModalOpen} animationType="slide" onRequestClose={() => setProjectModalOpen(false)}>
        <Screen
          title={projectEditingId ? 'Edit project' : 'Add project'}
          subtitle="Share what you built and link to your live demo or GitHub repository."
          action={<Button compact variant="text" title="Cancel" onPress={() => setProjectModalOpen(false)} />}
        >
          {error ? <Notice message={error} /> : null}
          <Card>
            <Field label="Project title *" onChangeText={(value) => setProjectForm({ ...projectForm, title: value })} placeholder="e.g. Workforce Management System" value={projectForm.title} />
            <ChoiceField
              label="Tag this project"
              options={[{ label: 'Employment', value: 'WORK' }, { label: 'Education', value: 'EDUCATION' }]}
              onChange={(value) => setProjectForm({ ...projectForm, taggedAs: value as CandidateProject['taggedAs'] })}
              value={projectForm.taggedAs}
            />
            <Field label="Client / organization *" onChangeText={(value) => setProjectForm({ ...projectForm, clientName: value })} placeholder="Personal project, college, or company" value={projectForm.clientName} />
            <ChoiceField
              label="Project status"
              options={[{ label: 'In progress', value: 'IN_PROGRESS' }, { label: 'Finished', value: 'FINISHED' }]}
              onChange={(value) => setProjectForm({ ...projectForm, status: value as CandidateProject['status'], endDate: value === 'IN_PROGRESS' ? '' : projectForm.endDate })}
              value={projectForm.status}
            />
            <Field label="Worked from (YYYY-MM)" onChangeText={(value) => setProjectForm({ ...projectForm, startDate: value })} placeholder="2024-01" value={projectForm.startDate} />
            {projectForm.status === 'FINISHED' ? <Field label="Worked to (YYYY-MM)" onChangeText={(value) => setProjectForm({ ...projectForm, endDate: value })} placeholder="2024-06" value={projectForm.endDate} /> : null}
            <Field label="Project details *" multiline onChangeText={(value) => setProjectForm({ ...projectForm, description: value })} placeholder="Describe the goal, your contribution, and technology used." value={projectForm.description} />
            <Field autoCapitalize="none" keyboardType="url" label="Live demo URL" onChangeText={(value) => setProjectForm({ ...projectForm, liveDemoUrl: value })} placeholder="https://your-live-project.example" value={projectForm.liveDemoUrl} />
            <Field autoCapitalize="none" keyboardType="url" label="GitHub repository URL" onChangeText={(value) => setProjectForm({ ...projectForm, githubUrl: value })} placeholder="https://github.com/username/repository" value={projectForm.githubUrl} />
          </Card>
          <Button title={projectEditingId ? 'Save changes' : 'Add project'} onPress={() => void saveProject()} loading={projectSaving} />
          {projectEditingId ? <Button variant="danger" title="Delete project" onPress={() => {
            const project = projects.find((entry) => entry.id === projectEditingId);
            if (project) confirmDeleteProject(project);
          }} /> : null}
        </Screen>
      </Modal>
      </Screen>
      {notice ? <View pointerEvents="none" style={styles.toastOverlay}><Notice message={notice} tone="success" /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  toastOverlay: { position: 'absolute', top: 10, left: 16, right: 16, zIndex: 100, elevation: 10 },
  uploadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  educationHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  educationHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  educationHeadingCopy: { flex: 1, gap: 6 },
  educationHeadingTitle: { color: colors.midnight, fontSize: 14, fontWeight: '900' },
  educationCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 15, backgroundColor: colors.background },
  educationCardCopy: { flex: 1, gap: 4 },
  educationCardLevel: { color: colors.muted, fontSize: 10, fontWeight: '800' },
  educationCardTitle: { color: colors.midnight, fontSize: 13, fontWeight: '900' },
  educationCardMeta: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  educationCourseType: { gap: 8 },
  educationFieldLabel: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  educationRadioRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  educationRadioOption: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 32, maxWidth: '100%' },
  educationRadio: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.muted, borderRadius: 9 },
  educationRadioSelected: { borderColor: colors.blue },
  educationRadioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue },
  educationRadioText: { flexShrink: 1, color: colors.ink, fontSize: 12 },
  educationYearRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  educationYearField: { flex: 1, minWidth: 0 },
  educationYearSeparator: { paddingBottom: 15, color: colors.muted, fontSize: 12, fontWeight: '700' },
  projectsCard: { gap: 12 },
  projectHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  projectHeadingCopy: { flex: 1, gap: 6 },
  projectCard: { gap: 8, padding: 13, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.background },
  projectCardHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  projectCardCopy: { flex: 1, gap: 4 },
  projectTitle: { color: colors.midnight, fontSize: 14, fontWeight: '900' },
  projectMeta: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  projectDescription: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  projectLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  aiField: { gap: 4 },
  aiFieldHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  aiFieldLabel: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  aiTextInput: { minHeight: 100, paddingHorizontal: 13, paddingVertical: 11, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 15 },
  uploadText: { flex: 1, gap: 4 },
  uploadTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  uploadHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  analysis: { gap: 10, paddingTop: 4 },
  insight: { gap: 4 },
  analysisScore: { color: colors.midnight, fontSize: 32, fontWeight: '900' },
  scoreLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  progressTrack: { height: 8, overflow: 'hidden', borderRadius: 5, backgroundColor: colors.line },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: colors.lime },
  insightTitle: { marginTop: 4, color: colors.midnight, fontSize: 14, fontWeight: '800' },
  insightText: { color: colors.ink, fontSize: 12, lineHeight: 18 },
});

function ResumeAnalysisCard({ analysis }: { analysis: ResumeAnalysis }) {
  const score = [analysis.resumeQualityScore, analysis.atsScore, analysis.score]
    .find((value) => typeof value === 'number' && Number.isFinite(value));
  const skills = Array.isArray(analysis.technicalSkills)
    ? analysis.technicalSkills
    : analysis.technicalSkills
      ? Object.entries(analysis.technicalSkills).flatMap(([category, items]) =>
        items.map((item) => `${category}: ${item}`))
      : [];
  const suggestions = analysis.recommendedImprovements || analysis.improvements || [];
  return (
    <View style={styles.analysis}>
      {score !== undefined ? (
        <>
          <Text style={styles.analysisScore}>{Math.max(0, Math.min(100, score))}<Text style={styles.scoreLabel}> / 100 resume score</Text></Text>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Resume quality score"
            accessibilityValue={{ min: 0, max: 100, now: Math.max(0, Math.min(100, score)) }}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, score))}%` }]} />
          </View>
        </>
      ) : null}
      <InsightList title="Skills identified" items={skills} />
      {analysis.phone ? <InsightList title="Phone found" items={[analysis.phone]} /> : null}
      {analysis.location ? <InsightList title="Location found" items={[analysis.location]} /> : null}
      {analysis.professionalSummary ? <InsightList title="Professional summary" items={[analysis.professionalSummary]} /> : null}
      {analysis.educationHistory?.length ? <InsightList title="Education found" items={analysis.educationHistory.map((entry) => [EDUCATION_LEVELS.find((item) => item.level === entry.level)?.label || entry.level, entry.qualification, entry.institution, entry.graduationYear].filter(Boolean).join(' · '))} /> : null}
      {analysis.workExperience?.length ? <InsightList title="Experience found" items={analysis.workExperience} /> : null}
      {analysis.experienceYears != null && analysis.experienceYears !== '' ? <InsightList title="Years of experience" items={[`${analysis.experienceYears} years`]} /> : null}
      <InsightList title="Strengths" items={analysis.strengths || []} />
      <InsightList title="Suggestions" items={[...(analysis.weaknesses || []), ...suggestions]} />
    </View>
  );
}

function InsightList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <View style={styles.insight}>
      <Text style={styles.insightTitle}>{title}</Text>
      {items.map((item, index) => <Text key={`${title}-${index}`} style={styles.insightText}>• {item}</Text>)}
    </View>
  );
}
