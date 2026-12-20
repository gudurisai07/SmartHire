import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiJson } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Notice } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';

type ChatRole = 'candidate' | 'recruiter';
type ChatExchange = {
  id: number;
  userMessage: string;
  assistantMessage: string;
  createdAt: string;
};

const suggestions: Record<ChatRole, string[]> = {
  candidate: [
    'How can I improve my resume?',
    'Help me prepare for an interview',
    'How should I follow up after applying?',
  ],
  recruiter: [
    'Help me write an inclusive job description',
    'Suggest structured interview questions',
    'How can I improve my hiring process?',
  ],
};

export function ChatScreen({ role }: { role: ChatRole }) {
  const { session } = useAuth();
  const [messages, setMessages] = useState<ChatExchange[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const feedRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const endpoint = `/api/chat/${role}/messages`;
  const isCandidate = role === 'candidate';

  useEffect(() => {
    let active = true;
    apiJson<ChatExchange[]>(endpoint)
      .then((history) => {
        if (!active) return;
        setMessages(history);
        setError('');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load your saved conversation.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [endpoint, session?.userId]);

  async function sendMessage(message = draft) {
    const trimmed = message.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    try {
      const exchange = await apiJson<ChatExchange>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
      });
      setMessages((current) => [...current, exchange]);
      setDraft('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send your message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.headerMark}><Text style={styles.headerMarkText}>S</Text></View>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{isCandidate ? 'CAREER SUPPORT' : 'HIRING SUPPORT'}</Text>
            <Text style={styles.title}>{isCandidate ? 'Career assistant' : 'Hiring assistant'}</Text>
            <Text style={styles.subtitle}>Private SmartHire chat · history saved</Text>
          </View>
        </View>
        {error ? <Notice message={error} /> : null}
        <ScrollView
          ref={feedRef}
          contentContainerStyle={styles.feed}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => feedRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        >
          {!messages.length && !loading ? (
            <View style={styles.welcome}>
              <View style={styles.spark}><Text style={styles.sparkText}>✦</Text></View>
              <Text style={styles.welcomeTitle}>
                {isCandidate ? 'What would you like help with?' : 'How can I support your hiring work?'}
              </Text>
              <Text style={styles.welcomeCopy}>
                {isCandidate
                  ? 'Get practical ideas for your resume, applications, or interview preparation.'
                  : 'Get thoughtful support with job descriptions, interviews, and recruitment operations.'}
              </Text>
              <View style={styles.suggestions}>
                {suggestions[role].map((suggestion) => (
                  <Pressable
                    accessibilityRole="button"
                    key={suggestion}
                    onPress={() => setDraft(suggestion)}
                    style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}
                  >
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                    <BootstrapIcon name="arrow-right" size={14} color={colors.blue} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.blue} />
              <Text style={styles.loadingText}>Loading saved chat…</Text>
            </View>
          ) : null}
          {messages.map((exchange) => (
            <View key={exchange.id} style={styles.exchange}>
              <View style={styles.userBubble}>
                <Text style={styles.messageLabel}>YOU</Text>
                <Text style={styles.userText}>{exchange.userMessage}</Text>
              </View>
              <View style={styles.assistantRow}>
                <View style={styles.assistantMark}><Text style={styles.assistantMarkText}>S</Text></View>
                <View style={styles.assistantBubble}>
                  <Text style={styles.messageLabel}>SMARTHIRE</Text>
                  <Text style={styles.assistantText}>{exchange.assistantMessage}</Text>
                </View>
              </View>
            </View>
          ))}
          {sending ? (
            <View style={styles.thinking} accessibilityRole="progressbar">
              <ActivityIndicator size="small" color={colors.blue} />
              <Text style={styles.loadingText}>Thinking through your question…</Text>
            </View>
          ) : null}
        </ScrollView>
        <View style={styles.composerWrap}>
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>
              AI can make mistakes. Don’t share passwords or sensitive personal information.
            </Text>
          </View>
          <View style={styles.composer}>
            <TextInput
              accessibilityLabel="Message SmartHire"
              editable={!loading && !sending}
              maxLength={2000}
              multiline
              onChangeText={setDraft}
              onSubmitEditing={() => void sendMessage()}
              placeholder={isCandidate ? 'Ask about your next career step…' : 'Ask about your hiring workflow…'}
              placeholderTextColor={colors.muted}
              returnKeyType="send"
              style={styles.input}
              value={draft}
            />
            <Pressable
              accessibilityLabel="Send message"
              accessibilityRole="button"
              accessibilityState={{ disabled: loading || sending || !draft.trim(), busy: sending }}
              disabled={loading || sending || !draft.trim()}
              onPress={() => void sendMessage()}
              style={({ pressed }) => [
                styles.sendButton,
                (!draft.trim() || loading || sending) && styles.sendDisabled,
                pressed && styles.pressed,
              ]}
            >
              {sending
                ? <ActivityIndicator size="small" color={colors.white} />
                : <BootstrapIcon name="arrow-right" size={18} color={colors.white} />}
            </Pressable>
          </View>
          <Text style={styles.characterCount}>{draft.length}/2000</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 16 },
  headerMark: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.midnight },
  headerMarkText: { color: colors.lime, fontSize: 22, fontWeight: '900' },
  headerCopy: { flex: 1, gap: 2 },
  eyebrow: { color: colors.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: colors.midnight, fontSize: 21, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 11 },
  feed: { flexGrow: 1, gap: 16, paddingTop: 8, paddingBottom: 20 },
  welcome: { flex: 1, justifyContent: 'center', paddingVertical: 22, gap: 12 },
  spark: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.limeSoft },
  sparkText: { color: colors.blue, fontSize: 22, fontWeight: '800' },
  welcomeTitle: { color: colors.midnight, fontSize: 23, lineHeight: 29, fontWeight: '900', letterSpacing: -0.5 },
  welcomeCopy: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  suggestions: { gap: 8, marginTop: 6 },
  suggestion: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 15, backgroundColor: colors.paper },
  suggestionText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '700' },
  exchange: { gap: 12 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '90%', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 18, borderBottomRightRadius: 5, backgroundColor: colors.blueSoft },
  messageLabel: { marginBottom: 5, color: colors.blue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  userText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  assistantMark: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.midnight },
  assistantMarkText: { color: colors.lime, fontSize: 13, fontWeight: '900' },
  assistantBubble: { flex: 1, padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 17, borderTopLeftRadius: 6, backgroundColor: colors.paper },
  assistantText: { color: colors.ink, fontSize: 14, lineHeight: 21 },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24 },
  loadingText: { color: colors.muted, fontSize: 12 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  composerWrap: { paddingTop: 10, paddingBottom: 6, borderTopWidth: 1, borderTopColor: colors.line },
  disclaimer: { paddingBottom: 8 },
  disclaimerText: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  composer: { minHeight: 52, paddingLeft: 13, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 18, backgroundColor: colors.paper },
  input: { flex: 1, maxHeight: 116, paddingVertical: 10, color: colors.ink, fontSize: 14, lineHeight: 20 },
  sendButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.blue },
  sendDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  characterCount: { paddingTop: 5, paddingRight: 4, color: colors.muted, fontSize: 9, textAlign: 'right' },
});
