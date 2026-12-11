import { useEffect, useState } from 'react';
import { Link, router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import { Button, Card, Field, Notice, Screen } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';
import { useAuth } from '@/auth/AuthContext';
import { apiFetch } from '@/lib/api';

export default function LoginScreen() {
  const { login } = useAuth();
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.brandMark}><Text style={styles.brandLetter}>S</Text></View>
        <Text style={styles.eyebrow}>SMART HIRING, SIMPLIFIED</Text>
        <Text style={styles.heading}>Welcome back.</Text>
        <Text style={styles.description}>Sign in to continue to your SmartHire workspace.</Text>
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
            <Text style={styles.switchText}>New to SmartHire? </Text>
            <Link href="/register" asChild>
              <Pressable style={styles.link}>
                <BootstrapIcon name="person" size={14} color={colors.green} />
                <Text style={styles.linkText}>Create account</Text>
              </Pressable>
            </Link>
          </View>
        </Card>
        <Text style={styles.coldStart}>First connection can take a little longer while the server wakes up.</Text>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', gap: 13 },
  brandMark: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.midnight },
  brandLetter: { color: colors.lime, fontSize: 28, fontWeight: '900' },
  eyebrow: { marginTop: 14, color: colors.green, fontSize: 11, fontWeight: '900', letterSpacing: 1.7 },
  heading: { color: colors.midnight, fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  description: { marginBottom: 8, color: colors.muted, fontSize: 15, lineHeight: 22 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', paddingTop: 2 },
  switchText: { color: colors.muted, fontSize: 13 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  linkText: { color: colors.green, fontSize: 13, fontWeight: '800' },
  coldStart: { marginTop: 4, color: colors.muted, fontSize: 12, textAlign: 'center' },
});
