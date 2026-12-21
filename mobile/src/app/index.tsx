import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { colors } from '@/constants/theme';

const INTRO_MIN_MS = 1700;

export default function IndexRoute() {
  const { session, loading } = useAuth();
  const settings = useSettings();
  const palette = paletteFor(settings.darkMode);

  // Phase: 'splash' → 'success' → redirect. Initialization = auth session restore.
  const [phase, setPhase] = useState<'splash' | 'success'>('splash');
  const [readyToRoute, setReadyToRoute] = useState(false);

  // Brand entrance
  const [logoScale] = useState(() => new Animated.Value(0.72));
  const [logoOpacity] = useState(() => new Animated.Value(0));

  // Rotating loading ring (real spinner, stops once initialization finishes)
  const [ringRotation] = useState(() => new Animated.Value(0));

  // Ambient glow pulse behind the logo
  const [glowPulse] = useState(() => new Animated.Value(0));

  // Success transition
  const [successOpacity] = useState(() => new Animated.Value(0));
  const [checkScale] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        damping: 11,
        stiffness: 150,
        mass: 0.7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
    ]);
    const ring = Animated.loop(
      Animated.timing(ringRotation, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );

    entrance.start();
    ring.start();
    glow.start();
    return () => {
      entrance.stop();
      ring.stop();
      glow.stop();
    };
  }, [logoOpacity, logoScale, ringRotation, glowPulse]);

  // Initialization finished (session restored or confirmed absent) → success animation.
  useEffect(() => {
    if (loading) return;
    const elapsed = Date.now();
    const remaining = Math.max(0, INTRO_MIN_MS - (elapsed % INTRO_MIN_MS));
    const timer = setTimeout(() => {
      setPhase('success');
      Animated.parallel([
        Animated.timing(successOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(checkScale, { toValue: 1, damping: 12, stiffness: 180, useNativeDriver: true }),
      ]).start(() => {
        // Brief hold so the success mark is visible, then route.
        setTimeout(() => setReadyToRoute(true), 550);
      });
    }, remaining);
    return () => clearTimeout(timer);
    // Only run once loading resolves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  if (readyToRoute) {
    if (!session) return <Redirect href="/register" />;
    if (session.role === 'RECRUITER') return <Redirect href="/(recruiter)" />;
    if (session.role === 'ADMIN') return <Redirect href="/admin" />;
    return <Redirect href="/(candidate)" />;
  }

  const glowScale = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] });
  const glowOpacity = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.6] });

  if (phase === 'success') {
    return (
      <View style={[styles.splash, { backgroundColor: palette.background }]}>
        <View pointerEvents="none" style={styles.glowTop} />
        <View pointerEvents="none" style={styles.glowBottom} />
        <Animated.View
          accessibilityLabel="SmartHire is ready"
          style={[styles.successGroup, { opacity: successOpacity }]}
        >
          <Animated.View style={[styles.successMark, { backgroundColor: palette.success, transform: [{ scale: checkScale }] }]}>
            <Text style={styles.successCheck}>✓</Text>
          </Animated.View>
          <Text style={[styles.brandName, { color: palette.text }]}>SmartHire</Text>
          <Text style={[styles.tagline, { color: palette.textMuted }]}>You are all set</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={[styles.splash, { backgroundColor: palette.background }]}>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      <View style={styles.brandGroup}>
        <Animated.View
          pointerEvents="none"
          style={[styles.glowHalo, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]}
        />
        <Animated.View
          style={[styles.logoFrame, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
        >
          <Image
            accessibilityLabel="SmartHire logo"
            source={require('../../assets/images/icon.png')}
            style={styles.logo}
          />
        </Animated.View>
        <Animated.Text style={[styles.brandName, { color: palette.text, opacity: logoOpacity }]}>
          SmartHire
        </Animated.Text>
        <Text style={[styles.tagline, { color: palette.textMuted }]}>Your career workspace</Text>
      </View>

      {/* Rotating circular loading ring — real spinner tied to initialization */}
      <View style={styles.ringTrack}>
        <Animated.View style={[styles.ringSpinner, { transform: [{ rotate: ringRotation }] }]}>
          <View style={[styles.ringArc, { borderTopColor: palette.accent, borderRightColor: palette.accent }]} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glowTop: {
    position: 'absolute',
    top: -150,
    right: -100,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: 'rgba(78, 85, 232, 0.18)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: -180,
    left: -120,
    width: 370,
    height: 370,
    borderRadius: 185,
    backgroundColor: 'rgba(139, 146, 255, 0.12)',
  },
  brandGroup: { alignItems: 'center', justifyContent: 'center', gap: 9 },
  glowHalo: {
    position: 'absolute',
    top: -44,
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: 'rgba(110, 118, 255, 0.35)',
  },
  logoFrame: {
    width: 88,
    height: 88,
    marginBottom: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(198, 202, 255, 0.4)',
    borderRadius: 27,
    backgroundColor: colors.midnight,
    shadowColor: '#8b92ff',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  logo: { width: '100%', height: '100%' },
  brandName: {
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  tagline: { fontSize: 14, fontWeight: '600' },
  ringTrack: {
    position: 'absolute',
    bottom: 56,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSpinner: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  ringArc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  successGroup: { alignItems: 'center', gap: 10 },
  successMark: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#168c67',
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  successCheck: { color: '#ffffff', fontSize: 30, fontWeight: '900' },
});
