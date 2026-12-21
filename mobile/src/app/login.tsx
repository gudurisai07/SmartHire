import { useEffect, useState } from 'react';
import { Link, router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import { Button, Card, Field, Notice, Screen } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { useAuth } from '@/auth/AuthContext';
import { apiFetch } from '@/lib/api';

export default function LoginScreen() {
  const { login } = useAuth();
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      router.replace('/');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in. Please try again.');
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
        <View style={[styles.brandMark, { backgroundColor: darkMode ? '#6d62f5' : '#11162c' }]}>
          <Text style={styles.brandLetter}>S</Text>
        </View>
        <Text style={[styles.heading, { color: palette.text }]}>Sign in</Text>
        <Text style={[styles.subheading, { color: palette.textMuted }]}>Welcome back to your SmartHire workspace.</Text>
        <Card>
          {error ? <Notice message={error} /> : null}
          {wakeError ? <Notice message={`SmartHire server is not ready yet: ${wakeError}`} tone="warning" /> : null}
          <Field
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            icon="envelope"
            label="Email address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            value={email}
          />
          <Field
            autoComplete="current-password"
            icon="lock"
            label="Password"
            onChangeText={setPassword}
            placeholder="Your password"
            secureTextEntry
            value={password}
          />
          <Button title="Sign in" icon="arrow-right" onPress={submit} loading={busy} />
          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: palette.textMuted }]}>New to SmartHire? </Text>
            <Link href="/register" asChild>
              <Pressable style={styles.link}>
                <BootstrapIcon name="person" size={14} color={palette.accent} />
                <Text style={[styles.linkText, { color: palette.accent }]}>Create account</Text>
              </Pressable>
            </Link>
          </View>
        </Card>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', gap: 12 },
  backBtn: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  brandMark: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 17 },
  brandLetter: { color: '#ffffff', fontSize: 28, fontWeight: '900' },
  heading: { fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  subheading: { fontSize: 14, marginBottom: 6 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', paddingTop: 4 },
  switchText: { fontSize: 13 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  linkText: { fontSize: 13, fontWeight: '800' },
});
