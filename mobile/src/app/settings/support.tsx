import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack } from 'expo-router';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';
import { StaggerIn } from '@/settings/components';

export default function SupportScreen() {
  const settings = useSettings();
  const palette = paletteFor(settings.darkMode);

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
          <Text style={[styles.headerTitle, { color: palette.text }]}>Help & support</Text>
          <View style={{ width: 42 }} />
        </View>

        <StaggerIn index={0} palette={palette}>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }, styles.padded]}>
            <BootstrapIcon name="life-preserver" size={26} color={palette.accent} />
            <Text style={[styles.cardTitle, { color: palette.text }]}>We are here to help</Text>
            <Text style={[styles.cardCopy, { color: palette.textMuted }]}>
              If something is not working — a sign-in problem, a stuck application, or a chatbot error —
              reach out and include what you were doing when it happened.
            </Text>
          </View>
        </StaggerIn>

        <StaggerIn index={1} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Reach us</Text>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <View style={[styles.linkRow, { borderTopColor: 'transparent' }]}>
              <BootstrapIcon name="envelope" size={17} color={palette.accent} />
              <Text style={[styles.linkText, { color: palette.text }]}>support@smarthire.app</Text>
            </View>
            <View style={[styles.linkRow, { borderTopColor: palette.line }]}>
              <BootstrapIcon name="chat-dots" size={17} color={palette.accent} />
              <Text style={[styles.linkText, { color: palette.text }]}>In-app: Assistant tab → ask your question</Text>
            </View>
          </View>
        </StaggerIn>

        <StaggerIn index={2} palette={palette}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>Common questions</Text>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            {[
              ['Why is the app slow to load at first?', 'The backend runs on a free tier and goes to sleep after inactivity. The first request wakes it up; this can take up to a minute.'],
              ['Why did my chat reply fail?', 'Chat replies need the AI provider configured on the server. If the provider is missing or slow, retry after a moment.'],
              ['How do I update my resume?', 'Open Profile → Resume & analysis, then upload a new PDF.'],
            ].map(([question, answer], index) => (
              <View key={question} style={[styles.faq, index > 0 && { borderTopColor: palette.line, borderTopWidth: 1 }]}>
                <Text style={[styles.faqQuestion, { color: palette.text }]}>{question}</Text>
                <Text style={[styles.faqAnswer, { color: palette.textMuted }]}>{answer}</Text>
              </View>
            ))}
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
  card: { borderRadius: 20, borderWidth: 1, paddingVertical: 6, paddingHorizontal: 8 },
  padded: { padding: 18, gap: 10, alignItems: 'flex-start' },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  cardCopy: { fontSize: 13, lineHeight: 19 },
  sectionLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginLeft: 4 },
  linkRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    borderTopWidth: 1,
  },
  linkText: { flex: 1, fontSize: 14, fontWeight: '600' },
  faq: { padding: 12, gap: 5 },
  faqQuestion: { fontSize: 14, fontWeight: '800' },
  faqAnswer: { fontSize: 13, lineHeight: 19 },
});
