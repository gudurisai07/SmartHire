import { useEffect, useState } from 'react';
import { Link, router } from 'expo-router';
import { Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Field, Notice, Screen } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { useAuth } from '@/auth/AuthContext';
import { apiFetch } from '@/lib/api';
import type { UserRole } from '@/lib/api';

export default function RegisterScreen() {
  const { register } = useAuth();
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'ADMIN'>>('CANDIDATE');
  const [error, setError] = useState('');
  const [wakeError, setWakeError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error(`Server connection failed (${response.status}).`);
      })
      .catch((reason: unknown) => {
        if (active) setWakeError(reason instanceof Error ? reason.message : 'Could not connect to SmartHire.');
      });
    return () => { active = false; };
  }, []);

  async function submit() {
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (role === 'RECRUITER' && !companyName.trim()) {
      setError('Enter your company name to create a recruiter account.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await register({ name, email, password, role, companyName });
      router.replace('/');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to welcome"
          onPress={() => router.canGoBack() ? router.back() : router.replace('/welcome')}
          style={[styles.backBtn, { borderColor: palette.line, backgroundColor: palette.surface }]}
        >
          <BootstrapIcon name="arrow-left" size={18} color={palette.text} />
        </Pressable>
        <View style={styles.heading}>
          <Image
            accessibilityLabel="SmartHire logo"
            source={require('../../assets/images/icon.png')}
            style={[styles.brandMark, { borderColor: palette.line }]}
          />
          <Text style={[styles.title, { color: palette.text }]}>Create account</Text>
        </View>
        <Card>
          {error ? <Notice message={error} /> : null}
          {wakeError ? <Notice message={`SmartHire server is not ready yet: ${wakeError}`} tone="warning" /> : null}
          <View style={styles.roleRow}>
            {(['CANDIDATE', 'RECRUITER'] as const).map((item) => (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ checked: role === item }}
                onPress={() => setRole(item)}
                style={[
                  styles.roleCard,
                  { borderColor: role === item ? palette.accent : palette.line, backgroundColor: role === item ? palette.accentSoft : palette.surface },
                ]}
              >
                <View style={styles.roleTitleRow}>
                  <BootstrapIcon name={item === 'CANDIDATE' ? 'person' : 'briefcase'} size={17} color={role === item ? palette.accent : palette.textMuted} />
                  <Text style={[styles.roleTitle, { color: palette.text }]}>{item === 'CANDIDATE' ? 'Candidate' : 'Recruiter'}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <Field icon="person" label="Full name" autoComplete="name" onChangeText={setName} placeholder="Your name" value={name} />
          {role === 'RECRUITER' ? (
            <Field icon="building" label="Company name" onChangeText={setCompanyName} placeholder="Your company" value={companyName} />
          ) : null}
          <Field
            icon="envelope"
            label="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            value={email}
          />
          <Field
            icon="lock"
            label="Password"
            autoComplete="new-password"
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            value={password}
          />
          <Button title="Create account" icon="arrow-right" onPress={submit} loading={busy} />
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Already have an account? </Text>
            <Link href="/login" style={styles.link}>Sign in</Link>
          </View>
        </Card>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', gap: 15, paddingVertical: 20 },
  backBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heading: { gap: 5 },
  brandMark: { width: 46, height: 46, marginBottom: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 15 },
  title: { color: colors.midnight, fontSize: 29, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  roleRow: { flexDirection: 'row', gap: 9 },
  roleCard: { flex: 1, gap: 7, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.white },
  roleSelected: { borderColor: colors.green, backgroundColor: colors.limeSoft },
  roleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  roleTitle: { color: colors.midnight, fontSize: 14, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', paddingTop: 2 },
  switchText: { color: colors.muted, fontSize: 13 },
  link: { color: colors.green, fontSize: 13, fontWeight: '800' },
});
