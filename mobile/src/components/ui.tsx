import { useState } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import type { BootstrapIconName } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';

type ScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}>;

export function Screen({ title, subtitle, action, children }: ScreenProps) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.screenContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {(title || action) && (
          <View style={styles.header}>
            <View style={styles.headerText}>
              {title ? <Text style={[styles.title, { color: palette.text }]}>{title}</Text> : null}
              {subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text> : null}
            </View>
            {action}
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: object }>) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'text';
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  icon?: BootstrapIconName;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  compact = false,
  icon,
}: ButtonProps) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const isDisabled = disabled || loading;
  const iconColor = variant === 'primary'
    ? '#ffffff'
    : variant === 'danger'
      ? palette.danger
      : palette.accent;
  const containerStyle = variant === 'primary'
    ? { backgroundColor: darkMode ? '#6d62f5' : colors.green, borderColor: 'transparent' }
    : variant === 'secondary'
      ? { backgroundColor: palette.surface, borderColor: palette.line, borderWidth: 1 }
      : variant === 'danger'
        ? { backgroundColor: palette.dangerSoft, borderColor: palette.danger, borderWidth: 1 }
        : { backgroundColor: 'transparent' };
  const textColor = variant === 'primary'
    ? '#ffffff'
    : variant === 'danger'
      ? palette.danger
      : palette.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        containerStyle,
        variant === 'text' && styles.button_text,
        compact && styles.buttonCompact,
        isDisabled && styles.buttonDisabled,
        pressed && !isDisabled && styles.buttonPressed,
      ]}
    >
      {loading ? <ActivityIndicator color={textColor} /> : null}
      {!loading && icon ? <BootstrapIcon name={icon} size={16} color={iconColor} /> : null}
      <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
}

type InputProps = React.ComponentProps<typeof TextInput> & {
  label: string;
  hint?: string;
  icon?: BootstrapIconName;
};

export function Field({ label, hint, icon, style, ...inputProps }: InputProps) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const inputBg = darkMode ? '#0f152b' : colors.white;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <View
        style={icon ? [styles.inputShell, { backgroundColor: inputBg, borderColor: palette.line }] : undefined}
      >
        {icon ? <BootstrapIcon name={icon} size={17} color={palette.textMuted} /> : null}
        <TextInput
          {...inputProps}
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { backgroundColor: inputBg, borderColor: palette.line, color: palette.text },
            icon && styles.iconInput,
            inputProps.multiline && styles.multiline,
            style,
          ]}
        />
      </View>
      {hint ? <Text style={[styles.hint, { color: palette.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

export type ChoiceOption = { label: string; value: string };

export function ChoiceField({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  options: ChoiceOption[];
  onChange: (value: string) => void;
  hint?: string;
}) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.value === value);
  const inputBg = darkMode ? '#0f152b' : colors.white;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label || 'Choose an option'}`}
        accessibilityState={{ expanded: visible }}
        onPress={() => setVisible(true)}
        style={[styles.choiceInput, { backgroundColor: inputBg, borderColor: palette.line }]}
      >
        <Text style={[styles.choiceValue, { color: selected ? palette.text : palette.textMuted }]}>
          {selected?.label || 'Choose an option'}
        </Text>
        <Text style={[styles.choiceChevron, { color: palette.textMuted }]}>⌄</Text>
      </Pressable>
      {hint ? <Text style={[styles.hint, { color: palette.textMuted }]}>{hint}</Text> : null}
      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.choiceModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close options"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.choiceModalSheet, { backgroundColor: palette.surface }]}>
            <Text style={[styles.choiceModalTitle, { color: palette.text }]}>{label}</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {options.map((option) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: option.value === value }}
                  key={option.value}
                  onPress={() => {
                    onChange(option.value);
                    setVisible(false);
                  }}
                  style={[styles.choiceOption, { borderTopColor: palette.line }]}
                >
                  <Text
                    style={[
                      styles.choiceOptionText,
                      { color: option.value === value ? palette.accent : palette.text },
                      option.value === value && styles.choiceOptionSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function Notice({
  message,
  tone = 'error',
}: {
  message: string;
  tone?: 'error' | 'success' | 'warning' | 'info';
}) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const bg = tone === 'success'
    ? palette.successSoft
    : tone === 'warning'
      ? (darkMode ? '#332814' : colors.amberSoft)
      : tone === 'info'
        ? palette.accentSoft
        : palette.dangerSoft;
  const fg = tone === 'success'
    ? palette.success
    : tone === 'warning'
      ? (darkMode ? '#ffd177' : colors.amber)
      : tone === 'info'
        ? palette.accent
        : palette.danger;

  return (
    <View style={[styles.notice, { backgroundColor: bg, borderColor: fg }]} accessibilityRole="alert">
      <Text style={[styles.noticeIcon, { color: fg }]}>
        {tone === 'success' ? '✓' : tone === 'info' ? 'i' : '!'}
      </Text>
      <Text style={[styles.noticeText, { color: fg }]}>{message}</Text>
    </View>
  );
}

export function LoadingState({ label = 'Loading SmartHire…' }: { label?: string }) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  return (
    <View style={[styles.loading, { backgroundColor: palette.background }]}>
      <ActivityIndicator size="large" color={palette.accent} />
      <Text style={[styles.loadingText, { color: palette.textMuted }]}>{label}</Text>
    </View>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  return <Text style={[styles.sectionTitle, { color: palette.text }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  screenContent: { flexGrow: 1, padding: 20, paddingBottom: 34, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 4 },
  headerText: { flex: 1, gap: 4 },
  title: { fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, lineHeight: 20 },
  card: {
    padding: 17,
    gap: 13,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: 16,
  },
  buttonCompact: { minHeight: 40, paddingHorizontal: 13 },
  button_text: { minHeight: 38, paddingHorizontal: 8 },
  buttonText: { fontSize: 14, fontWeight: '800' },
  buttonDisabled: { opacity: 0.55 },
  buttonPressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  field: { gap: 7 },
  label: { fontSize: 13, fontWeight: '700' },
  input: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 11, borderWidth: 1, borderRadius: 14, fontSize: 15 },
  inputShell: {
    minHeight: 48,
    paddingLeft: 13,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
  },
  iconInput: { flex: 1, minHeight: 44, paddingHorizontal: 0, borderWidth: 0, backgroundColor: 'transparent' },
  choiceInput: {
    minHeight: 46,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
  },
  choiceValue: { fontSize: 15 },
  choiceChevron: { fontSize: 22, lineHeight: 24 },
  choiceModalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(6, 10, 26, 0.62)' },
  choiceModalSheet: { maxHeight: '75%', padding: 18, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  choiceModalTitle: { paddingBottom: 12, fontSize: 18, fontWeight: '800' },
  choiceOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderTopWidth: 1 },
  choiceOptionText: { fontSize: 15 },
  choiceOptionSelected: { fontWeight: '800' },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  hint: { fontSize: 12, lineHeight: 17 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderWidth: 1, borderRadius: 14 },
  noticeIcon: { width: 22, textAlign: 'center', fontWeight: '900', fontSize: 15 },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  loading: { flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
});
