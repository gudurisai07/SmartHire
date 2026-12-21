import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '@/auth/AuthContext';
import { AuroraWaveBackground } from '@/components/AuroraWaveBackground';

const INTRO_MIN_MS = 1800;

export default function IndexRoute() {
  const { session, loading } = useAuth();
  const mountedAt = useRef<number | null>(null);
  const handledRef = useRef(false);

  const [phase, setPhase] = useState<'splash' | 'success'>('splash');
  const [readyToRoute, setReadyToRoute] = useState(false);

  const [logoScale] = useState(() => new Animated.Value(0.68));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textTranslate] = useState(() => new Animated.Value(12));
  const [ringRotation] = useState(() => new Animated.Value(0));
  const [glowPulse] = useState(() => new Animated.Value(0));
  const [successOpacity] = useState(() => new Animated.Value(0));
  const [checkScale] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    mountedAt.current = Date.now();
    const entrance = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          damping: 12,
          stiffness: 150,
          mass: 0.72,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslate, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    const ring = Animated.loop(
      Animated.timing(ringRotation, {
        toValue: 1,
        duration: 1050,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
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
  }, [logoOpacity, logoScale, textOpacity, textTranslate, ringRotation, glowPulse]);

  useEffect(() => {
    if (loading || handledRef.current) return undefined;
    handledRef.current = true;
    const elapsed = mountedAt.current == null ? 0 : Date.now() - mountedAt.current;
    const remaining = Math.max(0, INTRO_MIN_MS - elapsed);
    let routeTimer: ReturnType<typeof setTimeout> | undefined;

    const timer = setTimeout(() => {
      setPhase('success');
      Animated.parallel([
        Animated.timing(successOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.spring(checkScale, { toValue: 1, damping: 11, stiffness: 185, useNativeDriver: true }),
      ]).start(() => {
        routeTimer = setTimeout(() => setReadyToRoute(true), 520);
      });
    }, remaining);

    return () => {
      clearTimeout(timer);
      if (routeTimer) clearTimeout(routeTimer);
    };
  }, [loading, successOpacity, checkScale]);

  if (readyToRoute) {
    if (!session) return <Redirect href="/welcome" />;
    if (session.role === 'RECRUITER') return <Redirect href="/(recruiter)" />;
    if (session.role === 'ADMIN') return <Redirect href="/admin" />;
    return <Redirect href="/(candidate)" />;
  }

  const spin = ringRotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glowScale = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.24] });
  const glowOpacity = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.65] });

  return (
    <View style={styles.splash}>
      <StatusBar style="light" />
      <AuroraWaveBackground active={!readyToRoute} />

      {phase === 'success' ? (
        <Animated.View
          accessibilityLabel="SmartHire is ready"
          style={[styles.successGroup, { opacity: successOpacity }]}
        >
          <Animated.View style={[styles.successMark, { transform: [{ scale: checkScale }] }]}>
            <Text style={styles.successCheck}>✓</Text>
          </Animated.View>
          <Text style={styles.brandName}>SmartHire</Text>
          <Text style={styles.tagline}>Workspace ready</Text>
        </Animated.View>
      ) : (
        <>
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
            <Animated.View
              style={[
                styles.copyWrap,
                { opacity: textOpacity, transform: [{ translateY: textTranslate }] },
              ]}
            >
              <Text style={styles.brandName}>SmartHire</Text>
              <Text style={styles.tagline}>AI Career &amp; Hiring Workspace</Text>
            </Animated.View>
          </View>

          <View style={styles.loaderArea} accessibilityLabel="Initializing SmartHire">
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Svg width={44} height={44} viewBox="0 0 44 44">
                <Circle
                  cx="22"
                  cy="22"
                  r="18"
                  stroke="rgba(166, 157, 255, 0.2)"
                  strokeWidth="3"
                  fill="none"
                />
                <Circle
                  cx="22"
                  cy="22"
                  r="18"
                  stroke="#4de2f7"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="44 74"
                  fill="none"
                />
              </Svg>
            </Animated.View>
            <Text style={styles.loaderLabel}>
              {loading ? 'Restoring your session…' : 'Preparing workspace…'}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#050816',
    overflow: 'hidden',
  },
  brandGroup: { alignItems: 'center', justifyContent: 'center' },
  glowHalo: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(124, 109, 255, 0.42)',
  },
  logoFrame: {
    width: 96,
    height: 96,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(204, 200, 255, 0.52)',
    borderRadius: 28,
    backgroundColor: '#0c1230',
    shadowColor: '#8b80ff',
    shadowOpacity: 0.7,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  logo: { width: '100%', height: '100%' },
  copyWrap: { alignItems: 'center', marginTop: 18, gap: 5 },
  brandName: {
    color: '#f7f8ff',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.9,
  },
  tagline: {
    color: '#aeb8df',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  loaderArea: {
    position: 'absolute',
    bottom: 64,
    alignItems: 'center',
    gap: 12,
  },
  loaderLabel: {
    color: '#9aa6d1',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  successGroup: { alignItems: 'center', gap: 10 },
  successMark: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#22c58b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#22c58b',
    shadowOpacity: 0.55,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  successCheck: { color: '#ffffff', fontSize: 32, fontWeight: '900' },
});
