import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
  Image,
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
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const feedRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const endpoint = `/api/chat/${role}/messages`;
  const isCandidate = role === 'candidate';

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);
    apiJson<ChatExchange[]>(endpoint, { signal: controller.signal })
      .then((history) => {
        if (!active) return;
        setMessages(history);
        setError('');
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setHistoryLoadFailed(true);
        setError(reason instanceof Error ? reason.message : 'Could not load your saved conversation.');
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [endpoint, session?.userId, historyAttempt]);

  async function sendMessage(message = draft) {
    const trimmed = message.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError('');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);
    try {
      const exchange = await apiJson<ChatExchange>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ message: trimmed }),
        signal: controller.signal,
      });
      setMessages((current) => [...current, exchange]);
      setDraft('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send your message.');
    } finally {
      clearTimeout(timeoutId);
      setSending(false);
    }
  }

  function retryHistory() {
    setError('');
    setHistoryLoadFailed(false);
    setLoading(true);
    setHistoryAttempt((attempt) => attempt + 1);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={styles.container}
      >
        <View style={styles.header}>
          <Image
            accessibilityLabel="SmartHire logo"
            source={require('../../assets/images/icon.png')}
            style={styles.headerMark}
          />
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>SMARTHIRE AI</Text>
            <Text style={styles.title}>{isCandidate ? 'Career assistant' : 'Hiring assistant'}</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.subtitle}>Gemini · Private chat</Text>
            </View>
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
          {!messages.length && !loading && !historyLoadFailed ? (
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
          {historyLoadFailed ? (
            <View style={styles.loadError}>
              <Text style={styles.loadErrorTitle}>Conversation unavailable</Text>
              <Text style={styles.loadErrorCopy}>Check your connection, then retry loading your saved messages.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={retryHistory}
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              >
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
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
                <Text style={styles.userMessageLabel}>YOU</Text>
                <Text style={styles.userText}>{exchange.userMessage}</Text>
              </View>
              <View style={styles.assistantRow}>
                <View style={styles.assistantMark}><Text style={styles.assistantMarkText}>S</Text></View>
                <View style={styles.assistantBubble}>
                  <Text style={styles.assistantMessageLabel}>SMARTHIRE · GEMINI</Text>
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
  container: { flex: 1, paddingHorizontal: 14, paddingTop: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12, padding: 13, borderWidth: 1, borderColor: colors.line, borderRadius: 19, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.045, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  headerMark: { width: 43, height: 43, borderWidth: 1, borderColor: colors.line, borderRadius: 14 },
  headerCopy: { flex: 1, gap: 2 },
  eyebrow: { color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: colors.midnight, fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  subtitle: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  feed: { flexGrow: 1, gap: 16, paddingTop: 8, paddingBottom: 18 },
  welcome: { flex: 1, justifyContent: 'center', paddingVertical: 18, gap: 12 },
  spark: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e3ff', borderRadius: 15, backgroundColor: colors.white, shadowColor: colors.green, shadowOpacity: 0.1, shadowRadius: 12, elevation: 2 },
  sparkText: { color: colors.blue, fontSize: 22, fontWeight: '800' },
  welcomeTitle: { color: colors.midnight, fontSize: 24, lineHeight: 30, fontWeight: '900', letterSpacing: -0.65 },
  welcomeCopy: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  suggestions: { gap: 9, marginTop: 7 },
  suggestion: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.025, shadowRadius: 8, elevation: 1 },
  suggestionText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '700' },
  exchange: { gap: 12 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '90%', paddingHorizontal: 15, paddingVertical: 12, borderWidth: 1, borderColor: '#dfddff', borderRadius: 19, borderBottomRightRadius: 6, backgroundColor: colors.limeSoft },
  messageLabel: { marginBottom: 5, color: colors.blue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  userMessageLabel: { marginBottom: 5, color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  userText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  assistantMark: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 9, backgroundColor: colors.midnight },
  assistantMarkText: { color: colors.lime, fontSize: 13, fontWeight: '900' },
  assistantBubble: { flex: 1, padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 17, borderTopLeftRadius: 6, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.025, shadowRadius: 10, elevation: 1 },
  assistantMessageLabel: { marginBottom: 5, color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  assistantText: { color: colors.ink, fontSize: 14, lineHeight: 21 },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24 },
  loadError: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18 },
  loadErrorTitle: { color: colors.midnight, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  loadErrorCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  retryButton: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 17, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.white },
  retryButtonText: { color: colors.blue, fontSize: 12, fontWeight: '800' },
  loadingText: { color: colors.muted, fontSize: 12 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  composerWrap: { paddingTop: 9, paddingBottom: 5, borderTopWidth: 1, borderTopColor: colors.line },
  disclaimer: { paddingBottom: 8 },
  disclaimerText: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  composer: { minHeight: 54, paddingLeft: 14, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 20, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.055, shadowRadius: 13, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  input: { flex: 1, maxHeight: 116, paddingVertical: 10, color: colors.ink, fontSize: 14, lineHeight: 20 },
  sendButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.green, shadowColor: colors.green, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  sendDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  characterCount: { paddingTop: 5, paddingRight: 4, color: colors.muted, fontSize: 9, textAlign: 'right' },
});
