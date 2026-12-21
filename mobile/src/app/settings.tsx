import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { useAuth } from '@/auth/AuthContext';
import { apiJson } from '@/lib/api';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { Button, LoadingState } from '@/components/ui';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { ConfirmDialog, SettingsRow, StaggerIn, Toggle } from '@/settings/components';
import type { LanguageOption } from '@/settings/SettingsContext';

const languages: LanguageOption[] = ['English', 'हिन्दी', 'తెలుగు'];

const notificationRows: {
  key: 'jobAlerts' | 'applicationUpdates' | 'interviewReminders' | 'recruiterMessages' | 'general';
  title: string;
}[] = [
  { key: 'jobAlerts', title: 'Job alerts' },
  { key: 'applicationUpdates', title: 'Application updates' },
  { key: 'interviewReminders', title: 'Interview reminders' },
  { key: 'recruiterMessages', title: 'Recruiter messages' },
  { key: 'general', title: 'General notifications' },
];

export default function SettingsScreen() {
  const { session, logout } = useAuth();
  const settings = useSettings();
  const palette = paletteFor(settings.darkMode);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const isRecruiter = session?.role === 'RECRUITER';
  const profileEndpoint = isRecruiter ? '/api/recruiters/profile' : '/api/candidates/profile';
  const photoEndpoint = isRecruiter ? '/api/recruiters/photo' : '/api/candidates/photo';

  useFocusEffect(useCallback(() => {
    if (!session || session.role === 'ADMIN') return undefined;
    let active = true;
    apiJson<{ photoPath?: string | null }>(profileEndpoint)
      .then((profile) => {
        if (active) setPhotoPath(profile?.photoPath ?? null);
      })
      .catch(() => {
        if (active) setPhotoPath(null);
      });
    return () => { active = false; };
  }, [profileEndpoint, session]));

  if (!session) return <LoadingState />;

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(''), 2200);
  }

  async function confirmLogout() {
    setSigningOut(true);
    try {
      await logout();
      router.replace('/welcome');
    } finally {
      setSigningOut(false);
      setLogoutOpen(false);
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
          <Text style={[styles.headerTitle, { color: palette.text }]}>Settings</Text>
          <View style={{ width: 42 }} />
        </View>

        <StaggerIn index={0} palette={palette}>
          <View style={[styles.profileCard, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <ProfileAvatar name={session.name} photoPath={photoPath} photoEndpoint={photoEndpoint} size={62} />
            <View style={styles.profileMeta}>
              <Text style={[styles.profileName, { color: palette.text }]} numberOfLines={1}>{session.name}</Text>
              <Text style={[styles.profileEmail, { color: palette.textMuted }]} numberOfLines={1}>{session.email}</Text>
              <Text style={[styles.profileRole, { color: palette.accent }]}>{isRecruiter ? 'Recruiter' : 'Candidate'}</Text>
            </View>
            <Button
              compact
              variant="secondary"
              title="Edit"
              icon="pencil"
              onPress={() => router.push(isRecruiter ? '/(recruiter)/profile' : '/(candidate)/profile')}
            />
          </View>
        </StaggerIn>

        <StaggerIn index={1} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Account</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <SettingsRow
              icon="gear"
              title="Account settings"
              subtitle="Personal information and contact details"
              palette={palette}
              onPress={() => router.push(isRecruiter ? '/(recruiter)/profile' : '/(candidate)/profile')}
            />
            <View style={[styles.divider, { backgroundColor: palette.line }]} />
            <SettingsRow
              icon="shield-lock"
              title="Privacy & security"
              subtitle="Password and session management"
              palette={palette}
              onPress={() => router.push('/settings/privacy')}
            />
          </View>
        </StaggerIn>

        <StaggerIn index={2} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Preferences</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            {notificationRows.map((row) => (
              <View key={row.key} style={styles.notificationRow}>
                <Text style={[styles.notificationTitle, { color: palette.text }]}>{row.title}</Text>
                <Toggle
                  value={settings.notifications[row.key]}
                  onToggle={(next) => {
                    settings.setNotification(row.key, next);
                    showToast(next ? `${row.title} on` : `${row.title} off`);
                  }}
                  palette={palette}
                  label={row.title}
                />
              </View>
            ))}
            <View style={[styles.divider, { backgroundColor: palette.line, marginLeft: 8 }]} />
            <View style={styles.rowStatic}>
              <View style={[styles.rowIcon, { backgroundColor: palette.accentSoft }]}>
                <BootstrapIcon name="moon-stars" size={17} color={palette.accent} />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>Dark mode</Text>
                <Text style={[styles.rowSubtitle, { color: palette.textMuted }]}>Easier on the eyes at night</Text>
              </View>
              <Toggle
                value={settings.darkMode}
                onToggle={(next) => {
                  settings.setDarkMode(next);
                  showToast(next ? 'Dark mode on' : 'Light mode on');
                }}
                palette={palette}
                label="Dark mode"
              />
            </View>
            <View style={[styles.divider, { backgroundColor: palette.line }]} />
            <SettingsRow
              icon="translate"
              title="Language"
              value={settings.language}
              palette={palette}
              onPress={() => setLanguageOpen(true)}
            />
          </View>
        </StaggerIn>

        <StaggerIn index={3} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Support</Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <SettingsRow
              icon="question-circle"
              title="Help & support"
              subtitle="FAQs and ways to reach us"
              palette={palette}
              onPress={() => router.push('/settings/support')}
            />
            <View style={[styles.divider, { backgroundColor: palette.line }]} />
            <SettingsRow
              icon="info-circle"
              title="About SmartHire"
              subtitle="Version, credits, and legal"
              palette={palette}
              onPress={() => router.push('/settings/about')}
            />
          </View>
        </StaggerIn>

        <StaggerIn index={4} palette={palette}>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <SettingsRow
              icon="box-arrow-right"
              title="Log out"
              subtitle={`Sign out of ${session.email}`}
              palette={palette}
              danger
              onPress={() => setLogoutOpen(true)}
            />
          </View>
        </StaggerIn>

        <Text style={[styles.versionHint, { color: palette.textMuted }]}>SmartHire · v{version}</Text>
      </ScrollView>

      {toast ? (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={[styles.toast, { backgroundColor: palette.text }]}>
            <BootstrapIcon name="check-circle" size={16} color={palette.surface} />
            <Text style={[styles.toastText, { color: palette.background }]}>{toast}</Text>
          </View>
        </View>
      ) : null}

      <Modal transparent visible={languageOpen} animationType="slide" onRequestClose={() => setLanguageOpen(false)}>
        <View style={[styles.sheetRoot, { backgroundColor: 'rgba(10, 14, 28, 0.5)' }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => setLanguageOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
            <Text style={[styles.sheetTitle, { color: palette.text }]}>Language</Text>
            <Text style={[styles.sheetHint, { color: palette.textMuted }]}>
              The app interface is in English. Other selections are saved and applied when localized releases ship.
            </Text>
            {languages.map((language) => (
              <Pressable
                key={language}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.language === language }}
                onPress={() => {
                  settings.setLanguage(language);
                  setLanguageOpen(false);
                  showToast(`Language set to ${language}`);
                }}
                style={[styles.sheetOption, { borderTopColor: palette.line }]}
              >
                <Text style={[styles.sheetOptionText, { color: settings.language === language ? palette.accent : palette.text }]}>
                  {language}
                </Text>
                {settings.language === language ? <BootstrapIcon name="check2" size={17} color={palette.accent} /> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={logoutOpen}
        title="Sign out of SmartHire?"
        message="You will need to sign in again to access your account on this device."
        confirmLabel="Log out"
        palette={palette}
        busy={signingOut}
        onConfirm={() => void confirmLogout()}
        onCancel={() => !signingOut && setLogoutOpen(false)}
      />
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
  headerTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
  },
  profileMeta: { flex: 1, gap: 2 },
  profileName: { fontSize: 17, fontWeight: '800' },
  profileEmail: { fontSize: 13 },
  profileRole: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 2 },
  sectionLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginLeft: 4 },
  group: { borderRadius: 20, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 8, gap: 2 },
  rowStatic: { minHeight: 56, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 13 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowSubtitle: { fontSize: 12, lineHeight: 17 },
  notificationRow: {
    minHeight: 46,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notificationTitle: { fontSize: 14, fontWeight: '600' },
  divider: { height: 1, marginVertical: 4, marginLeft: 8, opacity: 0.6 },
  versionHint: { textAlign: 'center', fontSize: 12, fontWeight: '600' },
  toastWrap: { position: 'absolute', bottom: 30, left: 0, right: 0, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  toastText: { fontSize: 13, fontWeight: '700' },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    paddingBottom: 26,
    paddingHorizontal: 18,
    paddingTop: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', paddingBottom: 2 },
  sheetHint: { fontSize: 12, lineHeight: 17, paddingBottom: 8 },
  sheetOption: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: 4,
  },
  sheetOptionText: { fontSize: 15, fontWeight: '700' },
});
