import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { apiJson, persistSession } from '@/lib/api';
import type { AuthSession } from '@/lib/api';
import { Button, Field, Notice } from '@/components/ui';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { SettingsRow, StaggerIn } from '@/settings/components';

/**
 * Privacy & Security screen. Password changes go through the existing
 * backend endpoint; everything shown reflects real supported features.
 */
export default function PrivacyScreen() {
  const { session } = useAuth();
  const settings = useSettings();
  const palette = paletteFor(settings.darkMode);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function changePassword() {
    if (busy) return;
    setError('');
    setSuccess('');
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 12) {
      setError('The new password must be at least 12 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a new password different from your current one.');
      return;
    }
    setBusy(true);
    try {
      const updatedSession = await apiJson<AuthSession>('/api/account/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      if (updatedSession?.token) {
        await persistSession(updatedSession);
      }
      setSuccess('Your password has been updated. Other devices must sign in again.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ statusBarStyle: palette.statusBarStyle }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={[styles.backButton, { borderColor: palette.line, backgroundColor: palette.surface }]}
          >
            <BootstrapIcon name="arrow-left" size={18} color={palette.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Privacy & security</Text>
          <View style={{ width: 42 }} />
        </View>

        <StaggerIn index={0} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Password</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }, styles.paddedGroup]}>
            <Text style={[styles.groupCopy, { color: palette.textMuted }]}>
              Update the password you use to sign in to SmartHire.
            </Text>
            {error ? <Notice message={error} tone="error" /> : null}
            {success ? <Notice message={success} tone="success" /> : null}
            <Field
              label="Current password"
              secureTextEntry
              autoComplete="password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <Field
              label="New password"
              secureTextEntry
              autoComplete="new-password"
              hint="At least 12 characters."
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <Field
              label="Confirm new password"
              secureTextEntry
              autoComplete="new-password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <Button title={busy ? 'Updating…' : 'Update password'} onPress={() => void changePassword()} loading={busy} />
          </View>
        </StaggerIn>

        <StaggerIn index={1} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Sessions</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <SettingsRow
              icon="box-arrow-right"
              title="Sign out everywhere"
              subtitle="Sign out of this device from Settings → Log out. Other devices are signed out when their session expires."
              palette={palette}
            />
          </View>
        </StaggerIn>

        <StaggerIn index={2} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Data</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <SettingsRow
              icon="lock"
              title="Account"
              subtitle={`Signed in as ${session?.email || 'unknown'}`}
              palette={palette}
            />
          </View>
        </StaggerIn>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, padding: 20, paddingBottom: 40, gap: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  sectionLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginLeft: 4 },
  group: { borderRadius: 20, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 8, gap: 2 },
  paddedGroup: { padding: 16, gap: 12 },
  groupCopy: { fontSize: 13, lineHeight: 18 },
});
