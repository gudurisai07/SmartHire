import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack } from 'expo-router';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { StaggerIn } from '@/settings/components';
import Constants from 'expo-constants';

export default function AboutScreen() {
  const settings = useSettings();
  const palette = paletteFor(settings.darkMode);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ statusBarStyle: palette.statusBarStyle }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={[styles.backButton, { borderColor: palette.line, backgroundColor: palette.surface }]}
          >
            <BootstrapIcon name="arrow-left" size={18} color={palette.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: palette.text }]}>About</Text>
          <View style={{ width: 42 }} />
        </View>

        <StaggerIn index={0} palette={palette}>
          <View style={[styles.hero, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <View style={[styles.logoFrame, { backgroundColor: palette.background, borderColor: palette.line }]}>
              <BootstrapIcon name="briefcase" size={30} color={palette.accent} />
            </View>
            <Text style={[styles.brand, { color: palette.text }]}>SmartHire</Text>
            <Text style={[styles.tagline, { color: palette.textMuted }]}>Your career workspace</Text>
          </View>
        </StaggerIn>

        <StaggerIn index={1} palette={palette}>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <View style={[styles.infoRow, { borderTopWidth: 0 }]}>
              <Text style={[styles.infoLabel, { color: palette.textMuted }]}>Version</Text>
              <Text style={[styles.infoValue, { color: palette.text }]}>{version}</Text>
            </View>
            <View style={[styles.infoRow, { borderTopColor: palette.line }]}>
              <Text style={[styles.infoLabel, { color: palette.textMuted }]}>Platform</Text>
              <Text style={[styles.infoValue, { color: palette.text }]}>Android · Expo</Text>
            </View>
            <View style={[styles.infoRow, { borderTopColor: palette.line }]}>
              <Text style={[styles.infoLabel, { color: palette.textMuted }]}>AI assistant</Text>
              <Text style={[styles.infoValue, { color: palette.text }]}>SmartHire AI (Gemini)</Text>
            </View>
          </View>
        </StaggerIn>

        <StaggerIn index={2} palette={palette}>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }, styles.padded]}>
            <Text style={[styles.copy, { color: palette.textMuted }]}>
              SmartHire connects candidates and recruiters with AI-assisted job matching, resume analysis,
              and interview preparation. Your data is stored securely and never sold.
            </Text>
          </View>
        </StaggerIn>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1, padding: 20, paddingBottom: 40, gap: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  hero: { alignItems: 'center', gap: 6, padding: 28, borderRadius: 24, borderWidth: 1 },
  logoFrame: {
    width: 76,
    height: 76,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  brand: { fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  tagline: { fontSize: 13, fontWeight: '600' },
  card: { borderRadius: 20, borderWidth: 1, paddingVertical: 4, paddingHorizontal: 14 },
  padded: { padding: 16 },
  copy: { fontSize: 13, lineHeight: 20 },
  infoRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
  },
  infoLabel: { fontSize: 14, fontWeight: '600' },
  infoValue: { fontSize: 14, fontWeight: '800' },
});
