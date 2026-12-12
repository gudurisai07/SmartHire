import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getDocumentAsync } from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { apiFetch, apiJson, responseErrorMessage } from '@/lib/api';
import type { CandidateProfile } from '@/lib/models';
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
  strengths?: string[];
  weaknesses?: string[];
  recommendedImprovements?: string[];
  improvements?: string[];
};

const emptyProfile: CandidateProfile = {
  name: '', email: '', phone: '', location: '', education: '', graduationYear: null, experienceYears: null,
  skills: '', experience: '', professionalSummary: '', resumePath: null,
  photoPath: null, resumeFileName: null, latitude: null, longitude: null,
};

const CUSTOM_EDUCATION = '__other__';
const EDUCATION_OPTIONS = [
  { label: 'High school / 10th', value: 'High school / 10th' },
  { label: 'Intermediate / 12th', value: 'Intermediate / 12th' },
  { label: 'Diploma', value: 'Diploma' },
  { label: 'ITI', value: 'ITI' },
  { label: "Bachelor's degree", value: "Bachelor's degree" },
  { label: 'B.A.', value: 'B.A.' },
  { label: 'B.Sc.', value: 'B.Sc.' },
  { label: 'B.Com', value: 'B.Com' },
  { label: 'BBA', value: 'BBA' },
  { label: 'BCA', value: 'BCA' },
  { label: 'B.E.', value: 'B.E.' },
  { label: 'B.Tech', value: 'B.Tech' },
  { label: "Master's degree", value: "Master's degree" },
  { label: 'M.A.', value: 'M.A.' },
  { label: 'M.Sc.', value: 'M.Sc.' },
  { label: 'M.Com', value: 'M.Com' },
  { label: 'MBA', value: 'MBA' },
  { label: 'MCA', value: 'MCA' },
  { label: 'M.E.', value: 'M.E.' },
  { label: 'M.Tech', value: 'M.Tech' },
  { label: 'PhD / Doctorate', value: 'PhD / Doctorate' },
  { label: 'Other (enter manually)', value: CUSTOM_EDUCATION },
];
const EDUCATION_VALUES = new Set(EDUCATION_OPTIONS.map((option) => option.value));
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
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [educationCustom, setEducationCustom] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);

  const reportPhotoError = useCallback((message: string) => setError(message), []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const loaded = await apiJson<CandidateProfile>('/api/candidates/profile');
      setProfile({
        ...loaded,
        education: loaded.education && !EDUCATION_VALUES.has(loaded.education)
          ? CUSTOM_EDUCATION
          : loaded.education,
      });
      setEducationCustom(
        loaded.education && !EDUCATION_VALUES.has(loaded.education) ? loaded.education : '',
      );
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

  async function saveProfile() {
    if (!profile.name.trim()) {
      setError('Enter your name before saving.');
      return;
    }
    if (profile.phone && !isValidPhoneNumber(profile.phone)) {
      setError('Enter a valid phone number using the selected country code.');
      return;
    }
    const isCustomEducation = profile.education === CUSTOM_EDUCATION
      || Boolean(profile.education && !EDUCATION_VALUES.has(profile.education));
    if (isCustomEducation && !educationCustom.trim()) {
      setError('Enter your education level or choose a listed option.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await apiJson<CandidateProfile>('/api/candidates/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          name: profile.name.trim(),
          education: isCustomEducation ? educationCustom.trim() : profile.education,
          phone: profile.phone || null,
          graduationYear: profile.graduationYear ? Number(profile.graduationYear) : null,
          experienceYears: profile.experienceYears == null ? null : Number(profile.experienceYears),
        }),
      });
      setProfile({
        ...saved,
        education: saved.education && !EDUCATION_VALUES.has(saved.education)
          ? CUSTOM_EDUCATION
          : saved.education,
      });
      setEducationCustom(saved.education && !EDUCATION_VALUES.has(saved.education) ? saved.education : '');
      setNotice('Your profile has been saved.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your profile.');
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
      setNotice('Your resume was uploaded and is ready to use when applying.');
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
      setNotice('Resume analysis is ready.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not analyze your resume.');
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) return <LoadingState label="Loading your profile…" />;

  return (
    <Screen
      title="Your profile"
      subtitle="Keep your details current so employers can get to know you."
      action={<Button compact variant="text" title="Sign out" onPress={() => void logout()} />}
    >
      {error ? <Notice message={error} /> : null}
      {notice ? <Notice message={notice} tone="success" /> : null}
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
        <SectionTitle>Experience and education</SectionTitle>
        <ChoiceField
          label="Education"
          options={EDUCATION_OPTIONS}
          value={profile.education || ''}
          onChange={(value) => {
            if (value === CUSTOM_EDUCATION) {
              if (profile.education && !EDUCATION_VALUES.has(profile.education)) setEducationCustom(profile.education);
              update('education', CUSTOM_EDUCATION);
            } else {
              setEducationCustom('');
              update('education', value);
            }
          }}
        />
        {profile.education === CUSTOM_EDUCATION
          || Boolean(profile.education && !EDUCATION_VALUES.has(profile.education)) ? (
          <Field
            label="Other education"
            onChangeText={setEducationCustom}
            placeholder="Enter your qualification"
            value={educationCustom}
          />
        ) : null}
        <ChoiceField
          label="Graduation year"
          options={GRADUATION_YEAR_OPTIONS}
          onChange={(value) => update('graduationYear', value ? Number(value) : null)}
          value={profile.graduationYear?.toString() || ''}
        />
        <ChoiceField
          label="Years of experience"
          options={EXPERIENCE_YEAR_OPTIONS}
          onChange={(value) => update('experienceYears', value ? Number(value) : null)}
          value={profile.experienceYears?.toString() || ''}
        />
        <Field label="Skills" multiline onChangeText={(value) => update('skills', value)} placeholder="Java, React, communication…" value={profile.skills || ''} />
        <Field label="Experience details" multiline onChangeText={(value) => update('experience', value)} placeholder="Summarize your work experience" value={profile.experience || ''} />
        <Field label="Professional summary" multiline onChangeText={(value) => update('professionalSummary', value)} placeholder="A short introduction about your career" value={profile.professionalSummary || ''} />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  uploadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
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
