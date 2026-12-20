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

type ScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}>;

export function Screen({ title, subtitle, action, children }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.screenContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {(title || action) && (
          <View style={styles.header}>
            <View style={styles.headerText}>
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
  return <View style={[styles.card, style]}>{children}</View>;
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
  const isDisabled = disabled || loading;
  const iconColor = variant === 'primary' ? colors.white : variant === 'danger' ? colors.danger : colors.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        compact && styles.buttonCompact,
        isDisabled && styles.buttonDisabled,
        pressed && !isDisabled && styles.buttonPressed,
      ]}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? colors.white : colors.green} /> : null}
      {!loading && icon ? <BootstrapIcon name={icon} size={16} color={iconColor} /> : null}
      <Text style={[styles.buttonText, styles[`buttonText_${variant}`]]}>{title}</Text>
    </Pressable>
  );
}

type InputProps = React.ComponentProps<typeof TextInput> & {
  label: string;
  hint?: string;
  icon?: BootstrapIconName;
};

export function Field({ label, hint, icon, style, ...inputProps }: InputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={icon ? styles.inputShell : undefined}>
        {icon ? <BootstrapIcon name={icon} size={17} color={colors.muted} /> : null}
        <TextInput
          {...inputProps}
          placeholderTextColor={colors.muted}
          style={[styles.input, icon && styles.iconInput, inputProps.multiline && styles.multiline, style]}
        />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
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
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.value === value);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label || 'Choose an option'}`}
        accessibilityState={{ expanded: visible }}
        onPress={() => setVisible(true)}
        style={styles.choiceInput}
      >
        <Text style={[styles.choiceValue, !selected && styles.choicePlaceholder]}>
          {selected?.label || 'Choose an option'}
        </Text>
        <Text style={styles.choiceChevron}>⌄</Text>
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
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
          <View style={styles.choiceModalSheet}>
            <Text style={styles.choiceModalTitle}>{label}</Text>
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
                  style={styles.choiceOption}
                >
                  <Text style={[
                    styles.choiceOptionText,
                    option.value === value && styles.choiceOptionSelected,
                  ]}>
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
  return (
    <View style={[styles.notice, styles[`notice_${tone}`]]} accessibilityRole="alert">
      <Text style={[styles.noticeIcon, styles[`noticeIcon_${tone}`]]}>
        {tone === 'success' ? '✓' : tone === 'info' ? 'i' : '!'}
      </Text>
      <Text style={[styles.noticeText, styles[`noticeText_${tone}`]]}>{message}</Text>
    </View>
  );
}

export function LoadingState({ label = 'Loading SmartHire…' }: { label?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.green} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  screenContent: { flexGrow: 1, padding: 20, paddingBottom: 34, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 4 },
  headerText: { flex: 1, gap: 4 },
  title: { color: colors.midnight, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: { padding: 17, gap: 13, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, shadowColor: colors.midnight, shadowOpacity: 0.045, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  button: { minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 16 },
  buttonCompact: { minHeight: 40, paddingHorizontal: 13 },
  button_primary: { backgroundColor: colors.green, shadowColor: colors.green, shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  button_secondary: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  button_danger: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: '#f0d0ca' },
  button_text: { minHeight: 38, paddingHorizontal: 8, backgroundColor: 'transparent' },
  buttonText: { fontSize: 14, fontWeight: '800' },
  buttonText_primary: { color: colors.white },
  buttonText_secondary: { color: colors.green },
  buttonText_danger: { color: colors.danger },
  buttonText_text: { color: colors.green },
  buttonDisabled: { opacity: 0.55 },
  buttonPressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  field: { gap: 7 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  input: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 11, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 15 },
  inputShell: { minHeight: 48, paddingLeft: 13, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.white },
  iconInput: { flex: 1, minHeight: 44, paddingHorizontal: 0, borderWidth: 0, backgroundColor: 'transparent' },
  choiceInput: { minHeight: 46, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.white },
  choiceValue: { color: colors.ink, fontSize: 15 },
  choicePlaceholder: { color: colors.muted },
  choiceChevron: { color: colors.muted, fontSize: 22, lineHeight: 24 },
  choiceModalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16, 24, 39, 0.42)' },
  choiceModalSheet: { maxHeight: '75%', padding: 18, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.paper },
  choiceModalTitle: { paddingBottom: 12, color: colors.midnight, fontSize: 18, fontWeight: '800' },
  choiceOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: colors.line },
  choiceOptionText: { color: colors.ink, fontSize: 15 },
  choiceOptionSelected: { color: colors.green, fontWeight: '800' },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderWidth: 1, borderRadius: 14 },
  notice_error: { borderColor: '#f0d0ca', backgroundColor: colors.dangerSoft },
  notice_success: { borderColor: '#cde4d1', backgroundColor: colors.successSoft },
  notice_warning: { borderColor: '#efdfb8', backgroundColor: colors.amberSoft },
  notice_info: { borderColor: '#d6e4f2', backgroundColor: colors.blueSoft },
  noticeIcon: { width: 23, height: 23, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', borderRadius: 12, fontWeight: '900' },
  noticeIcon_error: { color: colors.danger, backgroundColor: '#ffe1dc' },
  noticeIcon_success: { color: colors.success, backgroundColor: '#d9f0de' },
  noticeIcon_warning: { color: colors.amber, backgroundColor: '#f7eac8' },
  noticeIcon_info: { color: colors.blue, backgroundColor: '#dceafa' },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  noticeText_error: { color: colors.danger },
  noticeText_success: { color: colors.success },
  noticeText_warning: { color: colors.amber },
  noticeText_info: { color: colors.blue },
  loading: { flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: colors.muted, fontSize: 14 },
  sectionTitle: { color: colors.midnight, fontSize: 17, fontWeight: '800' },
});
