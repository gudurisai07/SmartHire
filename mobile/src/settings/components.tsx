import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import type { BootstrapIconName } from '@/components/BootstrapIcon';
import type { Palette } from './palette';

/** Staggered fade + rise entrance for settings sections. */
export function StaggerIn({
  index,
  palette,
  children,
}: {
  index: number;
  palette: Palette;
  children: ReactNode;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      delay: 70 * index,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, index]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [{
          translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
        }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Animated toggle switch with a glowing active state. */
export function Toggle({
  value,
  onToggle,
  palette,
  label,
}: {
  value: boolean;
  onToggle: (next: boolean) => void;
  palette: Palette;
  label: string;
}) {
  const [position] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.spring(position, {
      toValue: value ? 1 : 0,
      damping: 15,
      stiffness: 180,
      useNativeDriver: true,
    }).start();
  }, [value, position]);

  const translateX = position.interpolate({ inputRange: [0, 1], outputRange: [2, 22] });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onToggle(!value)}
      style={[
        styles.toggleTrack,
        { backgroundColor: value ? palette.accent : palette.line },
      ]}
    >
      <Animated.View
        style={[
          styles.toggleThumb,
          { transform: [{ translateX }] },
          value && styles.toggleThumbGlow,
        ]}
      />
    </Pressable>
  );
}

/** A tappable settings row with icon, title, optional value, and chevron. */
export function SettingsRow({
  icon,
  title,
  subtitle,
  value,
  palette,
  onPress,
  danger,
  trailing,
}: {
  icon: BootstrapIconName;
  title: string;
  subtitle?: string;
  value?: string;
  palette: Palette;
  onPress?: () => void;
  danger?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? palette.surfaceAlt : 'transparent' },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? palette.dangerSoft : palette.accentSoft }]}>
        <BootstrapIcon name={icon} size={17} color={danger ? palette.danger : palette.accent} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: danger ? palette.danger : palette.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: palette.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {value ? (
        <Text style={[styles.rowValue, { color: palette.textMuted }]}>{value}</Text>
      ) : null}
      {trailing}
      {onPress && !trailing ? (
        <BootstrapIcon name="chevron-right" size={16} color={palette.textMuted} />
      ) : null}
    </Pressable>
  );
}

/** Premium confirmation dialog used for destructive actions like logout. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  palette,
  onConfirm,
  onCancel,
  busy,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  palette: Palette;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const [scale] = useState(() => new Animated.Value(0.9));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, damping: 16, stiffness: 200, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(0.9);
      opacity.setValue(0);
    }
  }, [visible, scale, opacity]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.dialogRoot}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel" style={StyleSheet.absoluteFill} onPress={onCancel} />
        <Animated.View style={[styles.dialogCard, { backgroundColor: palette.surface, opacity, transform: [{ scale }] }]}>
          <View style={[styles.dialogIcon, { backgroundColor: palette.dangerSoft }]}>
            <BootstrapIcon name="box-arrow-right" size={22} color={palette.danger} />
          </View>
          <Text style={[styles.dialogTitle, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.dialogMessage, { color: palette.textMuted }]}>{message}</Text>
          <View style={styles.dialogActions}>
            <Pressable accessibilityRole="button" onPress={onCancel} style={[styles.dialogButton, { borderColor: palette.line }]}>
              <Text style={[styles.dialogButtonText, { color: palette.text }]}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              disabled={busy}
              style={[styles.dialogButton, { backgroundColor: palette.danger, borderColor: palette.danger, opacity: busy ? 0.6 : 1 }]}
            >
              <Text style={[styles.dialogButtonText, { color: '#ffffff' }]}>{busy ? 'Signing out…' : confirmLabel}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderRadius: 14,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  rowSubtitle: { fontSize: 12, lineHeight: 17 },
  rowValue: { fontSize: 13, fontWeight: '600' },
  toggleTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  toggleThumbGlow: {
    shadowColor: '#4e55e8',
    shadowOpacity: 0.7,
    shadowRadius: 8,
  },
  dialogRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 14, 28, 0.55)',
    padding: 28,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderRadius: 24,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  dialogIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogTitle: { fontSize: 19, fontWeight: '800', textAlign: 'center' },
  dialogMessage: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  dialogActions: { flexDirection: 'row', gap: 10, marginTop: 6, alignSelf: 'stretch' },
  dialogButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogButtonText: { fontSize: 14, fontWeight: '800' },
});
