import { useEffect, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuroraWaveBackground } from '@/components/AuroraWaveBackground';
import { BootstrapIcon } from '@/components/BootstrapIcon';

export default function WelcomeScreen() {
  const [fade] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(18));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <AuroraWaveBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <Animated.View style={[styles.content, { opacity: fade, transform: [{ translateY: rise }] }]}>
          <View style={styles.hero}>
            <View style={styles.logoFrame}>
              <Image
                accessibilityLabel="SmartHire logo"
                source={require('../../assets/images/icon.png')}
                style={styles.logo}
              />
            </View>
            <View style={styles.pill}>
              <View style={styles.pillDot} />
              <Text style={styles.pillText}>AI CAREER &amp; HIRING PLATFORM</Text>
            </View>
            <Text style={styles.title}>Where ambition meets its next move.</Text>
            <Text style={styles.subtitle}>
              Analyze your resume, match with active roles, practice interviews, or manage hiring pipelines from anywhere.
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/login')}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.primaryBtnText}>Sign in</Text>
              <BootstrapIcon name="arrow-right" size={18} color="#ffffff" />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/register')}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <BootstrapIcon name="person" size={17} color="#dcd8ff" />
              <Text style={styles.secondaryBtnText}>Create account</Text>
            </Pressable>

            <Text style={styles.footerNote}>Candidates and recruiters share one secure SmartHire account.</Text>
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050816' },
  safe: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingVertical: 28, justifyContent: 'space-between' },
  hero: { marginTop: 42, alignItems: 'flex-start', gap: 16 },
  logoFrame: {
    width: 68,
    height: 68,
    borderRadius: 21,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(196, 192, 255, 0.45)',
    backgroundColor: '#0c1230',
    shadowColor: '#8b80ff',
    shadowOpacity: 0.6,
    shadowRadius: 22,
    elevation: 10,
  },
  logo: { width: '100%', height: '100%' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(166, 157, 255, 0.35)',
    backgroundColor: 'rgba(124, 109, 255, 0.16)',
  },
  pillDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#45e0a8' },
  pillText: { color: '#c9c4ff', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: '#f7f8ff', fontSize: 36, lineHeight: 40, fontWeight: '900', letterSpacing: -1 },
  subtitle: { color: '#adb7de', fontSize: 15, lineHeight: 23, fontWeight: '500' },
  actions: { gap: 12, marginBottom: 8 },
  primaryBtn: {
    minHeight: 56,
    borderRadius: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#6d62f5',
    borderWidth: 1,
    borderColor: 'rgba(198, 192, 255, 0.5)',
    shadowColor: '#6d62f5',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  secondaryBtn: {
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(20, 27, 60, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(176, 186, 255, 0.3)',
  },
  secondaryBtnText: { color: '#eceeff', fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  footerNote: { color: '#828eb8', fontSize: 12, textAlign: 'center', marginTop: 4 },
});
