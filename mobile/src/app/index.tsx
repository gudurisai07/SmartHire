import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { colors } from '@/constants/theme';

const INTRO_DURATION_MS = 1650;
let hasPlayedStartupAnimation = false;

export default function IndexRoute() {
  const { session, loading } = useAuth();
  const [introComplete, setIntroComplete] = useState(hasPlayedStartupAnimation);
  const [logoScale] = useState(() => new Animated.Value(0.72));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [orbitProgress] = useState(() => new Animated.Value(0));
  const [pulseProgress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (hasPlayedStartupAnimation) return;

    const entrance = Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        damping: 11,
        stiffness: 150,
        mass: 0.7,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]);
    const orbit = Animated.loop(
      Animated.timing(orbitProgress, {
        toValue: 1,
        duration: 2200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseProgress, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseProgress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    const timer = setTimeout(() => {
      hasPlayedStartupAnimation = true;
      setIntroComplete(true);
    }, INTRO_DURATION_MS);

    entrance.start();
    orbit.start();
    pulse.start();

    return () => {
      clearTimeout(timer);
      entrance.stop();
      orbit.stop();
      pulse.stop();
    };
  }, [logoOpacity, logoScale, orbitProgress, pulseProgress]);

  if (loading || !introComplete) {
    const orbitRotation = orbitProgress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });
    const pulseScale = pulseProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.82, 1.28],
    });
    const pulseOpacity = pulseProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.36, 0],
    });

    return (
      <View style={styles.splash}>
        <View pointerEvents="none" style={styles.glowTop} />
        <View pointerEvents="none" style={styles.glowBottom} />
        <View style={styles.brandGroup}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulse,
              { opacity: pulseOpacity, transform: [{ scale: pulseScale }] },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.orbit, { transform: [{ rotate: orbitRotation }] }]}
          >
            <View style={styles.orbitDot} />
          </Animated.View>
          <Animated.View
            style={[
              styles.logoFrame,
              { opacity: logoOpacity, transform: [{ scale: logoScale }] },
            ]}
          >
            <Image
              accessibilityLabel="SmartHire logo"
              source={require('../../assets/images/icon.png')}
              style={styles.logo}
            />
          </Animated.View>
          <Animated.Text style={[styles.brandName, { opacity: logoOpacity }]}>
            SmartHire
          </Animated.Text>
          <Text style={styles.tagline}>Your career workspace</Text>
        </View>
        <View style={styles.loadingTrack}>
          <Animated.View style={[styles.loadingDot, { opacity: logoOpacity }]} />
        </View>
      </View>
    );
  }

  if (!session) return <Redirect href="/register" />;
  if (session.role === 'RECRUITER') return <Redirect href="/(recruiter)" />;
  if (session.role === 'ADMIN') return <Redirect href="/admin" />;
  return <Redirect href="/(candidate)" />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.midnight,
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
    backgroundColor: 'rgba(198, 202, 255, 0.1)',
  },
  brandGroup: { alignItems: 'center', justifyContent: 'center', gap: 9 },
  pulse: {
    position: 'absolute',
    top: -27,
    width: 142,
    height: 142,
    borderWidth: 1,
    borderColor: colors.lime,
    borderRadius: 36,
  },
  orbit: {
    position: 'absolute',
    top: -34,
    width: 156,
    height: 156,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(198, 202, 255, 0.24)',
    borderRadius: 78,
  },
  orbitDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.lime,
    shadowColor: colors.lime,
    shadowOpacity: 0.9,
    shadowRadius: 9,
    elevation: 5,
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
    shadowColor: colors.green,
    shadowOpacity: 0.36,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  logo: { width: '100%', height: '100%' },
  brandName: {
    color: colors.white,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  tagline: { color: 'rgba(255,255,255,0.62)', fontSize: 14, fontWeight: '600' },
  loadingTrack: {
    position: 'absolute',
    bottom: 56,
    width: 72,
    height: 3,
    overflow: 'hidden',
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  loadingDot: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.lime,
  },
});
