import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { apiFetch, apiJson, responseErrorMessage } from '@/lib/api';
import type { RecruiterProfile } from '@/lib/models';
import { useAuth } from '@/auth/AuthContext';
import { Button, Card, Field, LoadingState, Notice, Screen, SectionTitle } from '@/components/ui';
import { PhoneField } from '@/components/PhoneField';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { colors } from '@/constants/theme';

const emptyProfile: RecruiterProfile = {
  name: '', email: '', phone: '', companyName: '', companyDescription: '',
  companyWebsite: '', companyLocation: '', photoPath: null,
};

export default function RecruiterProfileScreen() {
  const { session, logout } = useAuth();
  const [profile, setProfile] = useState<RecruiterProfile>(emptyProfile);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const reportPhotoError = useCallback((message: string) => setError(message), []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      setProfile(await apiJson<RecruiterProfile>('/api/recruiters/profile'));
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your company profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadProfile();
  }, [loadProfile]));

  function update<K extends keyof RecruiterProfile>(key: K, value: RecruiterProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  async function saveProfile() {
    if (!profile.name.trim() || !profile.companyName.trim()) {
      setError('Enter your name and company name before saving.');
      return;
    }
    if (profile.phone && !isValidPhoneNumber(profile.phone)) {
      setError('Enter a valid phone number using the selected country code.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await apiJson<RecruiterProfile>('/api/recruiters/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          name: profile.name.trim(),
          companyName: profile.companyName.trim(),
          phone: profile.phone || null,
        }),
      });
      setProfile(saved);
      setNotice('Your company profile has been saved.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your company profile.');
    } finally {
      setSaving(false);
    }
  }

  async function uploadPhoto() {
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
    const mimeType = asset.mimeType || 'image/jpeg';
    if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') {
      setError('Choose a JPEG or PNG image.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const form = new FormData();
      const fileName = asset.fileName || 'company-photo.jpg';
      if (Platform.OS === 'web') {
        const fileResponse = await fetch(asset.uri);
        if (!fileResponse.ok) throw new Error('Could not read the selected photo. Please choose it again.');
        const blob = await fileResponse.blob();
        form.append('file', blob.slice(0, blob.size, mimeType), fileName);
      } else {
        const nativeForm = form as FormData & {
          append(field: string, file: { uri: string; name: string; type: string }): void;
        };
        nativeForm.append('file', { uri: asset.uri, name: fileName, type: mimeType });
      }
      const response = await apiFetch('/api/recruiters/photo', { method: 'POST', body: form });
      if (!response.ok) throw new Error(await responseErrorMessage(response));
      setProfile(await response.json() as RecruiterProfile);
      setNotice('Your company photo was uploaded.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload the company photo.');
    } finally {
      setUploading(false);
    }
  }

  if (loading) return <LoadingState label="Loading your company profile…" />;

  return (
    <Screen
      title="Company profile"
      subtitle="Give candidates a clear picture of your team and workplace."
      action={
        <View style={styles.headerActions}>
          <Button compact variant="text" title="Settings" icon="gear" onPress={() => router.push('/settings')} />
          <Button compact variant="text" title="Sign out" onPress={() => void logout()} />
        </View>
      }
    >
      {error ? <Notice message={error} /> : null}
      {notice ? <Notice message={notice} tone="success" /> : null}
      <Card>
        <SectionTitle>Your details</SectionTitle>
        <Field label="Your name" autoComplete="name" onChangeText={(value) => update('name', value)} value={profile.name} />
        <Field label="Account email" editable={false} value={profile.email || session?.email || ''} />
        <PhoneField value={profile.phone || ''} onChange={(value) => update('phone', value)} />
      </Card>
      <Card>
        <SectionTitle>Company information</SectionTitle>
        <Field label="Company name *" maxLength={150} onChangeText={(value) => update('companyName', value)} value={profile.companyName} />
        <Field label="Company location" onChangeText={(value) => update('companyLocation', value)} placeholder="City, country or remote" value={profile.companyLocation || ''} />
        <Field label="Website" autoCapitalize="none" autoComplete="url" keyboardType="url" onChangeText={(value) => update('companyWebsite', value)} placeholder="https://example.com" value={profile.companyWebsite || ''} />
        <Field label="About the company" multiline onChangeText={(value) => update('companyDescription', value)} placeholder="Tell candidates about your company" value={profile.companyDescription || ''} />
      </Card>
      <Card style={styles.photoCard}>
        <View style={styles.photoRow}>
          <ProfileAvatar
            name={profile.name || session?.name || 'Recruiter'}
            onLoadError={reportPhotoError}
            photoEndpoint="/api/recruiters/photo"
            photoPath={profile.photoPath}
            size={64}
          />
          <View style={styles.photoCopy}>
            <Text style={styles.photoTitle}>Company photo</Text>
            <Text style={styles.photoHint}>{profile.photoPath ? 'A company photo is saved to your profile.' : 'Add a JPEG or PNG image up to 5 MB.'}</Text>
          </View>
        </View>
        <Button variant="secondary" title={profile.photoPath ? 'Replace company photo' : 'Upload company photo'} onPress={() => void uploadPhoto()} loading={uploading} />
      </Card>
      <Button title="Save company profile" onPress={() => void saveProfile()} loading={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  photoCard: { gap: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoCopy: { flex: 1, gap: 4 },
  photoTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  photoHint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
});
