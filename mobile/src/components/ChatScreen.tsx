import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  Alert,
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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDocumentAsync } from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { apiFetch, apiJson, responseErrorMessage } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Button, Notice } from '@/components/ui';
import { BootstrapIcon } from '@/components/BootstrapIcon';
import { colors } from '@/constants/theme';
import { useSettings } from '@/settings/SettingsContext';
import { paletteFor } from '@/settings/palette';

type ChatRole = 'candidate' | 'recruiter';
type ChatExchange = {
  id: number;
  userMessage: string;
  assistantMessage: string;
  createdAt: string;
  attachments?: string[];
};
type ChatAttachment = { uri: string; name: string; mimeType: string; size: number };
type RecruiterJobDraft = {
  title: string;
  description: string;
  requiredSkills: string;
  qualification: string;
  experience: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  applicationDeadline: string;
  clarificationQuestion: string;
  readyToPost: boolean;
};

const suggestions: Record<ChatRole, string[]> = {
  candidate: [
    'How can I improve my resume?',
    'Help me prepare for an interview',
    'How should I follow up after applying?',
  ],
  recruiter: [
    'Draft one job: Backend Engineer, Java and Spring Boot, 3+ years, Hyderabad, full time',
    'Suggest structured interview questions',
    'How can I improve my hiring process?',
  ],
};

export function ChatScreen({ role }: { role: ChatRole }) {
  const { session } = useAuth();
  const { darkMode } = useSettings();
  const palette = paletteFor(darkMode);
  const router = useRouter();
  const [messages, setMessages] = useState<ChatExchange[]>([]);
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [jobDraft, setJobDraft] = useState<RecruiterJobDraft | null>(null);
  const [draftingJob, setDraftingJob] = useState(false);
  const [postingJob, setPostingJob] = useState(false);
  const feedRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const endpoint = `/api/chat/${role}/messages`;
  const isCandidate = role === 'candidate';

  function addAttachments(incoming: ChatAttachment[]) {
    if (attachments.length + incoming.length > 3) {
      setError('Attach no more than 3 files to one message.');
      return;
    }
    for (const attachment of incoming) {
      const extension = attachment.name.slice(attachment.name.lastIndexOf('.')).toLowerCase();
      const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(attachment.mimeType)
        || /\.(jpe?g|png|webp)$/i.test(attachment.name);
      const allowed = isImage || ['.pdf', '.docx', '.txt'].includes(extension);
      if (!allowed) {
        setError('Use JPG, PNG, WebP, PDF, DOCX, or TXT files.');
        return;
      }
      if (attachment.size > (isImage ? 5 : 10) * 1024 * 1024) {
        setError(isImage ? 'Images must be 5 MB or smaller.' : 'Documents must be 10 MB or smaller.');
        return;
      }
    }
    if ([...attachments, ...incoming].reduce((total, attachment) => total + attachment.size, 0) > 15 * 1024 * 1024) {
      setError('The combined attachment size must be 15 MB or less.');
      return;
    }
    setError('');
    setAttachments((current) => [...current, ...incoming]);
  }

  async function pickImages() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: Math.max(1, 3 - attachments.length),
        quality: 0.9,
      });
      if (result.canceled) return;
      addAttachments(result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName || `image-${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize || 0,
      })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open your image library.');
    }
  }

  async function pickDocuments() {
    try {
      const result = await getDocumentAsync({
        type: [
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
        ],
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      addAttachments(result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || (
          asset.name.toLowerCase().endsWith('.pdf') ? 'application/pdf'
            : asset.name.toLowerCase().endsWith('.docx')
              ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
              : 'text/plain'
        ),
        size: asset.size || 0,
      })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open your documents.');
    }
  }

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
    if ((!trimmed && !attachments.length) || sending) return;
    setSending(true);
    setError('');
    setJobDraft(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);
    try {
      let exchange: ChatExchange;
      if (attachments.length) {
        const body = new FormData();
        body.append('message', trimmed);
        for (const attachment of attachments) {
          if (Platform.OS === 'web') {
            const fileResponse = await fetch(attachment.uri);
            if (!fileResponse.ok) throw new Error(`Could not read ${attachment.name}. Choose it again.`);
            const blob = await fileResponse.blob();
            body.append('files', blob.slice(0, blob.size, attachment.mimeType), attachment.name);
          } else {
            const nativeBody = body as FormData & {
              append(field: string, file: { uri: string; name: string; type: string }): void;
            };
            nativeBody.append('files', {
              uri: attachment.uri,
              name: attachment.name,
              type: attachment.mimeType,
            });
          }
        }
        const response = await apiFetch(`${endpoint}/attachments`, {
          method: 'POST',
          body,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(await responseErrorMessage(response));
        exchange = await response.json() as ChatExchange;
      } else {
        exchange = await apiJson<ChatExchange>(endpoint, {
          method: 'POST',
          body: JSON.stringify({ message: trimmed }),
          signal: controller.signal,
        });
      }
      setMessages((current) => [...current, exchange]);
      setDraft('');
      setAttachments([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send your message.');
    } finally {
      clearTimeout(timeoutId);
      setSending(false);
    }
  }

  async function draftJobFromChat() {
    if (isCandidate || draftingJob || sending) return;
    const conversation = messages.slice(-8).map((exchange) =>
      `Recruiter: ${exchange.userMessage}\nAssistant: ${exchange.assistantMessage}`
    ).join('\n\n').trim().slice(-12000);
    if (!conversation) {
      setError('Start by describing one job opening in the chat.');
      return;
    }

    setDraftingJob(true);
    setError('');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);
    try {
      setJobDraft(await apiJson<RecruiterJobDraft>('/api/chat/recruiter/job-draft', {
        method: 'POST',
        body: JSON.stringify({ conversation }),
        signal: controller.signal,
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not draft this job.');
    } finally {
      clearTimeout(timeoutId);
      setDraftingJob(false);
    }
  }

  async function postJobDraft() {
    if (!jobDraft?.readyToPost || postingJob) return;
    setPostingJob(true);
    setError('');
    try {
      const posted = await apiJson<{ title: string }>('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title: jobDraft.title.trim(),
          description: jobDraft.description.trim(),
          requiredSkills: jobDraft.requiredSkills || '',
          qualification: jobDraft.qualification || 'Any qualification',
          experience: jobDraft.experience || '0 years',
          location: jobDraft.location || '',
          employmentType: jobDraft.employmentType || 'Full time',
          salaryRange: jobDraft.salaryRange || 'Not disclosed',
          applicationDeadline: jobDraft.applicationDeadline || null,
        }),
      });
      setJobDraft(null);
      router.push('/(recruiter)/jobs');
      Alert.alert('Job posted', `${posted.title} is now in Manage jobs.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not publish this job.');
    } finally {
      setPostingJob(false);
    }
  }

  function retryHistory() {
    setError('');
    setHistoryLoadFailed(false);
    setLoading(true);
    setHistoryAttempt((attempt) => attempt + 1);
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
              <View style={[styles.statusDot, { backgroundColor: historyLoadFailed ? colors.danger : loading ? colors.amber : colors.success }]} />
              <Text style={styles.subtitle}>
                {loading ? 'Connecting…' : historyLoadFailed ? 'Connection issue' : 'Connected'}
              </Text>
            </View>
          </View>
          {!isCandidate ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: loading || draftingJob || sending || !messages.length, busy: draftingJob }}
              disabled={loading || draftingJob || sending || !messages.length}
              onPress={() => void draftJobFromChat()}
              style={({ pressed }) => [styles.draftHeaderButton, pressed && styles.pressed]}
            >
              <BootstrapIcon name="file-earmark-check" size={15} color={colors.blue} />
              <Text style={styles.draftHeaderText}>{draftingJob ? 'Drafting…' : 'Draft job'}</Text>
            </Pressable>
          ) : null}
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
              <View style={[styles.spark, { backgroundColor: palette.accentSoft, borderColor: palette.line }]}><Text style={[styles.sparkText, { color: palette.accent }]}>✦</Text></View>
              <Text style={[styles.welcomeTitle, { color: palette.text }]}>
                {isCandidate ? 'What would you like help with?' : 'How can I support your hiring work?'}
              </Text>
              <Text style={[styles.welcomeCopy, { color: palette.textMuted }]}>
                {isCandidate
                  ? 'Get practical ideas for your resume, applications, or interview preparation.'
                  : 'Describe one opening, then review and post its AI draft.'}
              </Text>
              <View style={styles.suggestions}>
                {suggestions[role].map((suggestion) => (
                  <Pressable
                    accessibilityRole="button"
                    key={suggestion}
                    onPress={() => setDraft(suggestion)}
                    style={({ pressed }) => [styles.suggestion, { backgroundColor: palette.surface, borderColor: palette.line }, pressed && styles.pressed]}
                  >
                    <Text style={[styles.suggestionText, { color: palette.text }]}>{suggestion}</Text>
                    <BootstrapIcon name="arrow-right" size={14} color={palette.accent} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {historyLoadFailed ? (
            <View style={styles.loadError}>
              <Text style={[styles.loadErrorTitle, { color: palette.text }]}>Conversation unavailable</Text>
              <Text style={[styles.loadErrorCopy, { color: palette.textMuted }]}>Check your connection, then retry loading your saved messages.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={retryHistory}
                style={({ pressed }) => [styles.retryButton, { backgroundColor: palette.surface, borderColor: palette.line }, pressed && styles.pressed]}
              >
                <Text style={[styles.retryButtonText, { color: palette.accent }]}>Try again</Text>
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
              <View style={[styles.userBubble, { backgroundColor: palette.accentSoft, borderColor: palette.line }]}>
                <Text style={[styles.userMessageLabel, { color: palette.accent }]}>YOU</Text>
                <Text style={[styles.userText, { color: palette.text }]}>{exchange.userMessage}</Text>
                {exchange.attachments?.length ? (
                  <View style={styles.messageAttachments}>
                    {exchange.attachments.map((name) => (
                      <View key={name} style={[styles.attachmentChip, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                        <BootstrapIcon name={/\.(jpe?g|png|webp)$/i.test(name) ? 'image' : 'file-earmark'} size={13} color={palette.accent} />
                        <Text numberOfLines={1} style={[styles.attachmentName, { color: palette.text }]}>{name}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
              <View style={styles.assistantRow}>
                <View style={[styles.assistantMark, { backgroundColor: darkMode ? '#6d62f5' : colors.green }]}><Text style={styles.assistantMarkText}>S</Text></View>
                <View style={[styles.assistantBubble, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                  <Text style={[styles.assistantMessageLabel, { color: palette.accent }]}>SMARTHIRE AI</Text>
                  <Text selectable style={[styles.assistantText, { color: palette.text }]}>{exchange.assistantMessage}</Text>
                </View>
              </View>
            </View>
          ))}
          {draftingJob ? (
            <View style={styles.jobDraftLoading} accessibilityRole="progressbar">
              <ActivityIndicator size="small" color={colors.blue} />
              <Text style={styles.jobDraftCopy}>Preparing one job draft from your conversation…</Text>
            </View>
          ) : null}
          {jobDraft ? (
            <View style={styles.jobDraftCard} accessibilityLiveRegion="polite">
              <View style={styles.jobDraftHeading}>
                <View style={styles.jobDraftHeadingCopy}>
                  <Text style={styles.jobDraftEyebrow}>ONE JOB · AI DRAFT</Text>
                  <Text style={styles.jobDraftTitle}>{jobDraft.title || 'Job details needed'}</Text>
                </View>
                <Text style={[styles.jobDraftStatus, !jobDraft.readyToPost && styles.jobDraftStatusNeedsInfo]}>
                  {jobDraft.readyToPost ? 'Ready for review' : 'Needs details'}
                </Text>
              </View>
              {jobDraft.clarificationQuestion ? <Text style={styles.jobDraftCopy}>{jobDraft.clarificationQuestion}</Text> : null}
              {jobDraft.description ? <Text style={styles.jobDraftDescription}>{jobDraft.description}</Text> : null}
              {[
                ['Location', jobDraft.location],
                ['Employment', jobDraft.employmentType],
                ['Experience', jobDraft.experience],
                ['Skills', jobDraft.requiredSkills],
                ['Qualification', jobDraft.qualification],
                ['Salary', jobDraft.salaryRange],
                ['Deadline', jobDraft.applicationDeadline],
              ].filter(([, value]) => value).map(([label, value]) => (
                <View key={label} style={styles.jobDraftField}>
                  <Text style={styles.jobDraftFieldLabel}>{label}</Text>
                  <Text style={styles.jobDraftFieldValue}>{value}</Text>
                </View>
              ))}
              {jobDraft.readyToPost ? (
                <Button title="Post this job" onPress={() => void postJobDraft()} loading={postingJob} />
              ) : (
                <Text style={styles.jobDraftCopy}>Add the requested details in chat, then create a fresh draft.</Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={postingJob}
                onPress={() => setJobDraft(null)}
                style={({ pressed }) => [styles.dismissDraftButton, pressed && styles.pressed]}
              >
                <Text style={styles.dismissDraftText}>Dismiss draft</Text>
              </Pressable>
            </View>
          ) : null}
          {sending ? (
            <View style={styles.thinking} accessibilityRole="progressbar">
              <ActivityIndicator size="small" color={colors.blue} />
              <Text style={styles.loadingText}>Thinking through your question…</Text>
            </View>
          ) : null}
        </ScrollView>
          <View style={styles.composerWrap}>
            <View style={styles.disclaimer}>
              <Text style={[styles.disclaimerText, { color: palette.textMuted }]}>
                AI can make mistakes. Don’t share passwords or sensitive personal information.
              </Text>
            </View>
          {attachments.length ? (
            <View style={styles.selectedAttachments}>
              {attachments.map((attachment, index) => (
                <View key={`${attachment.name}-${index}`} style={styles.attachmentChip}>
                  <BootstrapIcon name={attachment.mimeType.startsWith('image/') ? 'image' : 'file-earmark'} size={13} color={colors.blue} />
                  <Text numberOfLines={1} style={styles.attachmentName}>{attachment.name}</Text>
                  <Pressable
                    accessibilityLabel={`Remove ${attachment.name}`}
                    accessibilityRole="button"
                    onPress={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    style={styles.removeAttachment}
                  >
                    <BootstrapIcon name="x-lg" size={11} color={colors.muted} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          <View style={[styles.composer, { backgroundColor: palette.surface, borderColor: palette.line }]}>
            <View style={styles.attachmentActions}>
              <Pressable
                accessibilityLabel="Attach an image"
                accessibilityRole="button"
                accessibilityState={{ disabled: loading || sending }}
                disabled={loading || sending}
                onPress={() => void pickImages()}
                style={({ pressed }) => [styles.attachmentButton, pressed && styles.pressed]}
              >
                <BootstrapIcon name="image" size={17} color={palette.accent} />
              </Pressable>
              <Pressable
                accessibilityLabel="Attach a document"
                accessibilityRole="button"
                accessibilityState={{ disabled: loading || sending }}
                disabled={loading || sending}
                onPress={() => void pickDocuments()}
                style={({ pressed }) => [styles.attachmentButton, pressed && styles.pressed]}
              >
                <BootstrapIcon name="paperclip" size={17} color={palette.accent} />
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Message SmartHire"
              editable={!loading && !sending}
              maxLength={2000}
              multiline
              onChangeText={setDraft}
              onSubmitEditing={() => void sendMessage()}
              placeholder={isCandidate ? 'Ask about your next career step…' : 'Ask about your hiring workflow…'}
              placeholderTextColor={palette.textMuted}
              returnKeyType="send"
              style={[styles.input, { color: palette.text }]}
              value={draft}
            />
            <Pressable
              accessibilityLabel="Send message"
              accessibilityRole="button"
              accessibilityState={{ disabled: loading || sending || (!draft.trim() && !attachments.length), busy: sending }}
              disabled={loading || sending || (!draft.trim() && !attachments.length)}
              onPress={() => void sendMessage()}
              style={({ pressed }) => [
                styles.sendButton,
                (!draft.trim() && !attachments.length || loading || sending) && styles.sendDisabled,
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12, padding: 14, borderWidth: 1, borderColor: '#292f51', borderRadius: 19, backgroundColor: colors.midnight, shadowColor: colors.midnight, shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  headerMark: { width: 43, height: 43, borderWidth: 1, borderColor: '#50577c', borderRadius: 14 },
  headerCopy: { flex: 1, gap: 2 },
  eyebrow: { color: colors.lime, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: colors.white, fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  subtitle: { color: '#c4c9df', fontSize: 10, fontWeight: '600' },
  feed: { flexGrow: 1, gap: 16, paddingTop: 8, paddingBottom: 18 },
  welcome: { flex: 1, justifyContent: 'center', paddingVertical: 18, gap: 12 },
  spark: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#dedcff', borderRadius: 15, backgroundColor: colors.limeSoft, shadowColor: colors.green, shadowOpacity: 0.14, shadowRadius: 12, elevation: 2 },
  sparkText: { color: colors.blue, fontSize: 22, fontWeight: '800' },
  welcomeTitle: { color: colors.midnight, fontSize: 24, lineHeight: 30, fontWeight: '900', letterSpacing: -0.65 },
  welcomeCopy: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  suggestions: { gap: 9, marginTop: 7 },
  suggestion: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderWidth: 1, borderColor: '#dedff3', borderRadius: 16, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.035, shadowRadius: 9, elevation: 1 },
  suggestionText: { flex: 1, color: colors.ink, fontSize: 12, fontWeight: '700' },
  selectedAttachments: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingBottom: 8 },
  messageAttachments: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  attachmentChip: { maxWidth: '100%', minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 5, borderWidth: 1, borderColor: colors.line, borderRadius: 10, backgroundColor: colors.background },
  attachmentName: { flexShrink: 1, maxWidth: 190, color: colors.ink, fontSize: 10, fontWeight: '600' },
  removeAttachment: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: colors.white },
  exchange: { gap: 12 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '90%', paddingHorizontal: 15, paddingVertical: 12, borderWidth: 1, borderColor: '#dfddff', borderRadius: 19, borderBottomRightRadius: 6, backgroundColor: colors.limeSoft },
  messageLabel: { marginBottom: 5, color: colors.blue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  userMessageLabel: { marginBottom: 5, color: colors.green, fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  userText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  assistantMark: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#5554d8', borderRadius: 9, backgroundColor: colors.green },
  assistantMarkText: { color: colors.white, fontSize: 13, fontWeight: '900' },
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
  composer: { minHeight: 54, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#d9daf2', borderRadius: 20, backgroundColor: colors.white, shadowColor: colors.midnight, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  attachmentActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  attachmentButton: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  input: { flex: 1, minWidth: 0, maxHeight: 116, paddingVertical: 10, color: colors.ink, fontSize: 14, lineHeight: 20 },
  sendButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.green, shadowColor: colors.green, shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  sendDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  characterCount: { paddingTop: 5, paddingRight: 4, color: colors.muted, fontSize: 9, textAlign: 'right' },
  draftHeaderButton: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: '#dedcff', borderRadius: 12, backgroundColor: '#f5f4ff' },
  draftHeaderText: { color: colors.blue, fontSize: 10, fontWeight: '800' },
  jobDraftCard: { gap: 10, padding: 14, borderWidth: 1, borderColor: '#dedcff', borderRadius: 18, backgroundColor: colors.white, shadowColor: colors.blue, shadowOpacity: 0.08, shadowRadius: 14, elevation: 2 },
  jobDraftHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  jobDraftHeadingCopy: { flex: 1, gap: 4 },
  jobDraftEyebrow: { color: colors.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  jobDraftTitle: { color: colors.midnight, fontSize: 17, fontWeight: '900' },
  jobDraftStatus: { overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, backgroundColor: '#e7f7ef', color: colors.success, fontSize: 9, fontWeight: '900' },
  jobDraftStatusNeedsInfo: { backgroundColor: '#fff2de', color: '#9a5a0d' },
  jobDraftCopy: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  jobDraftDescription: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  jobDraftField: { gap: 3, padding: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 11, backgroundColor: colors.background },
  jobDraftFieldLabel: { color: colors.muted, fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  jobDraftFieldValue: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  jobDraftLoading: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11 },
  dismissDraftButton: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 7 },
  dismissDraftText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
});
