import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

const PARTICLES = [
  { x: 0.14, y: 0.18, r: 2.5, color: '#a69dff' },
  { x: 0.84, y: 0.22, r: 3.0, color: '#4de2f7' },
  { x: 0.26, y: 0.72, r: 2.2, color: '#c264ff' },
  { x: 0.78, y: 0.68, r: 2.8, color: '#a69dff' },
  { x: 0.52, y: 0.14, r: 1.8, color: '#4de2f7' },
  { x: 0.1, y: 0.48, r: 2.0, color: '#4de2f7' },
  { x: 0.9, y: 0.46, r: 2.2, color: '#c264ff' },
  { x: 0.4, y: 0.84, r: 2.4, color: '#8b92ff' },
  { x: 0.68, y: 0.82, r: 1.8, color: '#4de2f7' },
];

/**
 * Video-inspired deep midnight animated wave ribbons, orbital rings,
 * ambient lighting, and floating particles built with native SVG + Animated.
 */
export function AuroraWaveBackground({ active = true }: { active?: boolean }) {
  const { width, height } = useWindowDimensions();
  const [waveShift] = useState(() => new Animated.Value(0));
  const [orbitSpin] = useState(() => new Animated.Value(0));
  const [glowPulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) return undefined;
    const wave = Animated.loop(
      Animated.sequence([
        Animated.timing(waveShift, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(waveShift, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const orbit = Animated.loop(
      Animated.timing(orbitSpin, {
        toValue: 1,
        duration: 18000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    wave.start();
    orbit.start();
    pulse.start();
    return () => {
      wave.stop();
      orbit.stop();
      pulse.stop();
    };
  }, [active, waveShift, orbitSpin, glowPulse]);

  const waveTranslateX = waveShift.interpolate({ inputRange: [0, 1], outputRange: [-28, 28] });
  const waveTranslateY = waveShift.interpolate({ inputRange: [0, 1], outputRange: [-12, 14] });
  const orbitRotate = orbitSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const orbitReverse = orbitSpin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const pulseOpacity = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });
  const pulseScale = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] });

  const ringSize = Math.min(width, height) * 0.78;
  const innerRingSize = ringSize * 0.72;

  return (
    <View pointerEvents="none" style={styles.root}>
      {/* Base midnight gradient + ambient glows */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#050816" />
            <Stop offset="50%" stopColor="#0b1130" />
            <Stop offset="100%" stopColor="#0d0a26" />
          </LinearGradient>
          <RadialGradient id="violetGlow" cx="76%" cy="20%" rx="55%" ry="42%">
            <Stop offset="0%" stopColor="#725bff" stopOpacity="0.46" />
            <Stop offset="100%" stopColor="#725bff" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="cyanGlow" cx="18%" cy="76%" rx="55%" ry="40%">
            <Stop offset="0%" stopColor="#26c8f5" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#26c8f5" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="magentaGlow" cx="50%" cy="48%" rx="48%" ry="38%">
            <Stop offset="0%" stopColor="#b04eff" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#b04eff" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d={`M0 0 H${width} V${height} H0 Z`} fill="url(#bgGrad)" />
        <Path d={`M0 0 H${width} V${height} H0 Z`} fill="url(#violetGlow)" />
        <Path d={`M0 0 H${width} V${height} H0 Z`} fill="url(#cyanGlow)" />
        <Path d={`M0 0 H${width} V${height} H0 Z`} fill="url(#magentaGlow)" />
        {PARTICLES.map((p, idx) => (
          <Circle key={idx} cx={p.x * width} cy={p.y * height} r={p.r} fill={p.color} opacity={0.62} />
        ))}
      </Svg>

      {/* Flowing curved wave ribbons */}
      <Animated.View
        style={[
          styles.waveLayer,
          { transform: [{ translateX: waveTranslateX }, { translateY: waveTranslateY }] },
        ]}
      >
        <Svg width={width + 80} height={height} style={{ marginLeft: -40 }}>
          <Defs>
            <LinearGradient id="ribbonA" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#4f46e5" stopOpacity="0" />
              <Stop offset="35%" stopColor="#7c6dff" stopOpacity="0.42" />
              <Stop offset="70%" stopColor="#4de2f7" stopOpacity="0.34" />
              <Stop offset="100%" stopColor="#c264ff" stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id="ribbonB" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#c264ff" stopOpacity="0" />
              <Stop offset="45%" stopColor="#8b62ff" stopOpacity="0.34" />
              <Stop offset="85%" stopColor="#35c3f0" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#35c3f0" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0 ${height * 0.28} C ${width * 0.3} ${height * 0.14}, ${width * 0.65} ${height * 0.42}, ${width + 80} ${height * 0.22}`}
            stroke="url(#ribbonA)"
            strokeWidth="3.5"
            fill="none"
          />
          <Path
            d={`M0 ${height * 0.72} C ${width * 0.28} ${height * 0.86}, ${width * 0.72} ${height * 0.58}, ${width + 80} ${height * 0.76}`}
            stroke="url(#ribbonB)"
            strokeWidth="3"
            fill="none"
          />
          <Path
            d={`M0 ${height * 0.62} C ${width * 0.36} ${height * 0.5}, ${width * 0.64} ${height * 0.82}, ${width + 80} ${height * 0.64} L ${width + 80} ${height} L 0 ${height} Z`}
            fill="url(#ribbonA)"
            opacity="0.14"
          />
        </Svg>
      </Animated.View>

      {/* Orbital rings */}
      <View style={styles.orbitWrap}>
        <Animated.View
          style={[
            styles.orbitOuter,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              transform: [{ rotate: orbitRotate }],
            },
          ]}
        >
          <View style={styles.orbitNodeCyan} />
        </Animated.View>
        <Animated.View
          style={[
            styles.orbitInner,
            {
              width: innerRingSize,
              height: innerRingSize,
              borderRadius: innerRingSize / 2,
              transform: [{ rotate: orbitReverse }],
            },
          ]}
        >
          <View style={styles.orbitNodeViolet} />
        </Animated.View>
        <Animated.View
          style={[
            styles.centerAura,
            { opacity: pulseOpacity, transform: [{ scale: pulseScale }] },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#050816', overflow: 'hidden' },
  waveLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  orbitWrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  orbitOuter: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(139, 130, 255, 0.22)',
    borderStyle: 'dashed',
  },
  orbitInner: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(77, 226, 247, 0.2)',
  },
  orbitNodeCyan: {
    position: 'absolute',
    top: -4,
    alignSelf: 'center',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4de2f7',
    shadowColor: '#4de2f7',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 4,
  },
  orbitNodeViolet: {
    position: 'absolute',
    bottom: -3.5,
    alignSelf: 'center',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#a69dff',
    shadowColor: '#a69dff',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 4,
  },
  centerAura: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(116, 102, 255, 0.2)',
  },
});
