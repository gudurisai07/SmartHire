import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const suggestions = {
  CANDIDATE: [
    'How can I improve my resume for backend roles?',
    'Help me prepare for a technical and behavioral interview',
    'How should I follow up after submitting an application?'
  ],
  RECRUITER: [
    'Draft one job: Backend Engineer, Java and Spring Boot, 3+ years, Hyderabad, full time',
    'Suggest structured interview questions for a full-stack role',
    'How can I make my hiring rubric fair and consistent?'
  ]
};

function formatMessageTime(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function ChatDesk({ role, onPublishJobDraft }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [failedMessage, setFailedMessage] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [jobDraft, setJobDraft] = useState(null);
  const [draftingJob, setDraftingJob] = useState(false);
  const [postingJob, setPostingJob] = useState(false);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const endpoint = `/api/chat/${role.toLowerCase()}/messages`;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    setLoading(true);
    setHistoryLoadFailed(false);
    setError('');
    api(endpoint, { signal: controller.signal })
      .then((history) => {
        if (!active) return;
        setMessages(Array.isArray(history) ? history : []);
      })
      .catch((reason) => {
        if (!active) return;
        setHistoryLoadFailed(true);
        setError(reason.message);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [endpoint, historyAttempt]);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [messages, sending, failedMessage]);

  async function sendPayload(messageText, filesToSend) {
    if ((!messageText && !filesToSend.length) || sending) return;
    setSending(true);
    setError('');
    setFailedMessage(null);
    setJobDraft(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      let exchange;
      if (filesToSend.length) {
        const body = new FormData();
        body.append('message', messageText);
        filesToSend.forEach(({ file }) => body.append('files', file));
        exchange = await api(`${endpoint}/attachments`, {
          method: 'POST',
          body,
          signal: controller.signal
        });
      } else {
        exchange = await api(endpoint, {
          method: 'POST',
          body: JSON.stringify({ message: messageText }),
          signal: controller.signal
        });
      }
      setMessages((current) => [...current, exchange]);
      setDraft('');
      setSelectedFiles([]);
    } catch (reason) {
      setError(reason.message);
      setFailedMessage({
        message: messageText,
        files: filesToSend,
        error: reason.message
      });
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
    }
  }

  async function sendMessage(event) {
    event?.preventDefault();
    await sendPayload(draft.trim(), selectedFiles);
  }

  async function retryFailed() {
    if (!failedMessage || sending) return;
    await sendPayload(failedMessage.message, failedMessage.files || []);
  }

  async function regenerateLast() {
    if (!messages.length || sending) return;
    const lastUserMessage = messages[messages.length - 1]?.userMessage;
    if (!lastUserMessage) return;
    await sendPayload(lastUserMessage, []);
  }

  async function clearConversation() {
    if (!messages.length || clearing || sending) return;
    if (!window.confirm('Clear your saved conversation history? This cannot be undone.')) return;
    setClearing(true);
    setError('');
    try {
      await api(endpoint, { method: 'DELETE' });
      setMessages([]);
      setJobDraft(null);
      setFailedMessage(null);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setClearing(false);
    }
  }

  async function copyMessage(id, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1800);
    } catch {
      setError('Could not copy message to clipboard.');
    }
  }

  async function draftJobFromChat() {
    if (role !== 'RECRUITER' || draftingJob || sending) return;
    const conversation = messages.slice(-8).map((exchange) =>
      `Recruiter: ${exchange.userMessage}\nAssistant: ${exchange.assistantMessage}`
    ).join('\n\n').trim().slice(-12000);
    if (!conversation) {
      setError('Start by describing one job opening in the chat.');
      inputRef.current?.focus();
      return;
    }

    setDraftingJob(true);
    setError('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      const result = await api('/api/chat/recruiter/job-draft', {
        method: 'POST',
        body: JSON.stringify({ conversation }),
        signal: controller.signal
      });
      setJobDraft(result);
    } catch (reason) {
      setError(reason.message);
    } finally {
      window.clearTimeout(timeoutId);
      setDraftingJob(false);
    }
  }

  async function postJobDraft() {
    if (!jobDraft?.readyToPost || !onPublishJobDraft || postingJob) return;
    setPostingJob(true);
    setError('');
    try {
      await onPublishJobDraft(jobDraft);
      setJobDraft(null);
    } catch (reason) {
      setError(reason.message);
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

  function chooseFiles(event) {
    const incoming = Array.from(event.target.files || []);
    event.target.value = '';
    if (!incoming.length) return;
    if (selectedFiles.length + incoming.length > 3) {
      setError('Attach no more than 3 files to one message.');
      return;
    }
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.docx', '.txt'];
    const nextFiles = incoming.map((file) => ({ file, id: `${file.name}-${file.lastModified}-${Math.random()}` }));
    for (const { file } of nextFiles) {
      const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
        || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!allowedExtensions.includes(extension) || (file.type && !isImage
          && !['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'application/octet-stream'].includes(file.type))) {
        setError('Use JPG, PNG, WebP, PDF, DOCX, or TXT files.');
        return;
      }
      const limit = isImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > limit) {
        setError(isImage ? 'Images must be 5 MB or smaller.' : 'Documents must be 10 MB or smaller.');
        return;
      }
    }
    const combined = [...selectedFiles, ...nextFiles];
    if (combined.reduce((total, item) => total + item.file.size, 0) > 15 * 1024 * 1024) {
      setError('The combined attachment size must be 15 MB or less.');
      return;
    }
    setError('');
    setSelectedFiles(combined);
  }

  const candidate = role === 'CANDIDATE';
  const assistantTitle = candidate ? 'Career assistant' : 'Hiring assistant';
  const statusClass = loading ? 'is-loading' : historyLoadFailed ? 'is-error' : '';
  const statusLabel = loading ? 'Connecting…' : historyLoadFailed ? 'Connection issue' : 'Connected';

  return (
    <section className="panel chat-desk" aria-label={assistantTitle}>
      <header className="chat-desk-header">
        <div className="chat-assistant-mark" aria-hidden="true"><span>S</span></div>
        <div className="chat-heading-copy">
          <p className="eyebrow">SMARTHIRE AI</p>
          <h2>{assistantTitle}</h2>
        </div>
        <div className="chat-header-actions">
          <div className={`chat-status-pill ${statusClass}`} role="status">
            <span /> {statusLabel}
          </div>
          {!candidate && (
            <button
              type="button"
              className="chat-job-draft-action"
              onClick={draftJobFromChat}
              disabled={loading || draftingJob || sending || !messages.length}
            >
              <i className={`bi ${draftingJob ? 'bi-arrow-repeat' : 'bi-magic'}`} aria-hidden="true" />
              {draftingJob ? 'Drafting…' : 'Draft one job'}
            </button>
          )}
          <button
            type="button"
            className="chat-clear-action"
            onClick={clearConversation}
            disabled={loading || sending || clearing || !messages.length}
            title="Clear saved conversation"
          >
            <i className={`bi ${clearing ? 'bi-arrow-repeat' : 'bi-trash3'}`} aria-hidden="true" />
            {clearing ? 'Clearing…' : 'Clear'}
          </button>
        </div>
      </header>

      {error && (
        <div className="notice error-notice" role="alert" style={{ margin: '12px 20px 0' }}>
          <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="chat-loading" role="status">
          <div className="chat-thinking-dots" aria-hidden="true" style={{ justifyContent: 'center', marginBottom: 12 }}>
            <i /><i /><i />
          </div>
          <p>Loading your saved conversation…</p>
        </div>
      ) : historyLoadFailed ? (
        <div className="chat-load-error" role="status">
          <span className="chat-load-error-mark" aria-hidden="true">!</span>
          <h3>Conversation unavailable</h3>
          <p>Your saved messages could not be loaded from the backend. Verify your connection or server configuration and retry.</p>
          <button type="button" className="primary-button compact-button" onClick={retryHistory}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <div className="chat-feed" ref={feedRef} role="log" aria-live="polite" aria-relevant="additions text">
          {!messages.length && !failedMessage && (
            <div className="chat-welcome">
              <div className="chat-welcome-spark" aria-hidden="true"><span>✦</span></div>
              <p className="chat-welcome-kicker">{candidate ? 'YOUR CAREER, WITH CLARITY' : 'YOUR HIRING, WITH CLARITY'}</p>
              <h3>{candidate ? 'What can I help you with?' : 'What are you hiring for?'}</h3>
              <p className="chat-welcome-copy">
                {candidate
                  ? 'Get practical, personalized guidance for your resume, applications, and interview prep.'
                  : 'Get thoughtful help drafting job postings, structuring interviews, and reviewing hiring criteria.'}
              </p>
              <div className="chat-suggestions">
                {suggestions[role].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setDraft(suggestion);
                      inputRef.current?.focus();
                    }}
                  >
                    <span>{suggestion}</span>
                    <span className="chat-suggestion-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((exchange, index) => {
            const isLast = index === messages.length - 1;
            const timeLabel = formatMessageTime(exchange.createdAt);
            return (
              <article className="chat-exchange" key={exchange.id}>
                <div className="chat-message user-message">
                  <span className="chat-message-label">You</span>
                  <p>{exchange.userMessage}</p>
                  {exchange.attachments?.length > 0 && (
                    <div className="chat-message-attachments" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {exchange.attachments.map((name, idx) => {
                        const image = /\.(jpe?g|png|webp)$/i.test(name);
                        return (
                          <span className="chat-attachment-chip" key={`${name}-${idx}`}>
                            <i className={`bi ${image ? 'bi-image' : 'bi-file-earmark-text'}`} aria-hidden="true" /> {name}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {timeLabel && <div className="chat-message-footer"><span className="chat-timestamp">{timeLabel}</span></div>}
                </div>

                <div className="chat-message assistant-message">
                  <span className="chat-message-label">
                    <span className="chat-mini-mark">S</span> SmartHire AI
                  </span>
                  <p>{exchange.assistantMessage}</p>
                  <div className="chat-message-footer">
                    <span className="chat-timestamp">{timeLabel}</span>
                    <div className="chat-msg-actions">
                      <button
                        type="button"
                        className="chat-msg-btn"
                        onClick={() => void copyMessage(exchange.id, exchange.assistantMessage)}
                      >
                        <i className={`bi ${copiedId === exchange.id ? 'bi-check2' : 'bi-clipboard'}`} aria-hidden="true" />
                        {copiedId === exchange.id ? 'Copied' : 'Copy'}
                      </button>
                      {isLast && (
                        <button
                          type="button"
                          className="chat-msg-btn"
                          disabled={sending}
                          onClick={() => void regenerateLast()}
                        >
                          <i className="bi bi-arrow-repeat" aria-hidden="true" /> Regenerate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {failedMessage && (
            <div className="chat-failed-bubble" role="alert">
              <strong style={{ fontSize: '0.82rem' }}>Message could not be sent</strong>
              <p style={{ margin: 0, fontSize: '0.88rem' }}>{failedMessage.message || '(Attachment only)'}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="secondary-button compact-button" onClick={() => void retryFailed()} disabled={sending}>
                  <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Retry
                </button>
                <button type="button" className="text-button" onClick={() => setFailedMessage(null)}>Dismiss</button>
              </div>
            </div>
          )}

          {draftingJob && (
            <div className="chat-job-draft-loader" role="status">
              <i aria-hidden="true" /> Turning the recruiter conversation into one job draft…
            </div>
          )}

          {jobDraft && (
            <article className="chat-job-draft-card" aria-live="polite">
              <div className="chat-job-draft-heading">
                <div>
                  <p>ONE JOB · AI DRAFT</p>
                  <h3>{jobDraft.title || 'Job details needed'}</h3>
                </div>
                <span className={`chat-job-draft-status${jobDraft.readyToPost ? '' : ' needs-info'}`}>
                  {jobDraft.readyToPost ? 'Ready for review' : 'Needs details'}
                </span>
              </div>
              {jobDraft.clarificationQuestion && <p className="chat-job-draft-copy">{jobDraft.clarificationQuestion}</p>}
              {jobDraft.description && <p className="chat-job-draft-copy chat-job-draft-description">{jobDraft.description}</p>}
              <div className="chat-job-draft-fields">
                {[
                  ['Location', jobDraft.location],
                  ['Employment', jobDraft.employmentType],
                  ['Experience', jobDraft.experience],
                  ['Skills', jobDraft.requiredSkills],
                  ['Qualification', jobDraft.qualification],
                  ['Salary', jobDraft.salaryRange],
                  ['Deadline', jobDraft.applicationDeadline]
                ].filter(([, value]) => value).map(([label, value]) => (
                  <div key={label}><span>{label}</span><strong>{value}</strong></div>
                ))}
              </div>
              <div className="chat-job-draft-actions">
                {jobDraft.readyToPost ? (
                  <button type="button" className="primary-button compact-button" disabled={postingJob} onClick={postJobDraft}>
                    <i className={`bi ${postingJob ? 'bi-arrow-repeat' : 'bi-send'}`} aria-hidden="true" />
                    {postingJob ? 'Posting job…' : 'Post this job'}
                  </button>
                ) : (
                  <button type="button" className="secondary-button compact-button" onClick={() => inputRef.current?.focus()}>
                    Add details in chat, then draft again
                  </button>
                )}
                <button type="button" className="secondary-button compact-button" onClick={() => setJobDraft(null)} disabled={postingJob}>
                  Dismiss
                </button>
              </div>
            </article>
          )}

          {sending && (
            <div className="chat-thinking" role="status">
              <span className="chat-mini-mark">S</span>
              <span className="chat-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
              <span style={{ color: '#b4bee0', fontSize: '0.82rem' }}>Preparing response…</span>
            </div>
          )}
        </div>
      )}

      <div className="chat-compose-area">
        <form className="chat-composer" onSubmit={sendMessage}>
          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt"
            multiple
            onChange={chooseFiles}
            aria-label="Choose images or documents"
          />
          <button
            type="button"
            className="chat-attach-button"
            aria-label="Attach an image or document"
            title="Attach an image or document"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || sending}
          >
            <i className="bi bi-paperclip" aria-hidden="true" />
          </button>
          <div className="chat-composer-main" style={{ flex: 1, minWidth: 0 }}>
            {selectedFiles.length > 0 && (
              <div className="chat-selected-files" aria-label="Selected attachments" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                {selectedFiles.map(({ file, id }) => {
                  const image = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
                  return (
                    <span className="chat-attachment-chip" key={id}>
                      <i className={`bi ${image ? 'bi-image' : 'bi-file-earmark-text'}`} aria-hidden="true" />{' '}
                      <span>{file.name}</span>{' '}
                      <button
                        type="button"
                        aria-label={`Remove ${file.name}`}
                        onClick={() => setSelectedFiles((current) => current.filter((item) => item.id !== id))}
                      >
                        <i className="bi bi-x-lg" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            <label className="visually-hidden" htmlFor={`${role.toLowerCase()}-chat-input`}>Message SmartHire</label>
            <textarea
              ref={inputRef}
              id={`${role.toLowerCase()}-chat-input`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={candidate ? 'Message your career assistant…' : 'Message your hiring assistant…'}
              maxLength={2000}
              rows={2}
              disabled={loading || sending}
            />
          </div>
          <button
            type="submit"
            className="chat-send-button"
            disabled={loading || sending || (!draft.trim() && !selectedFiles.length)}
            aria-label="Send message"
          >
            {sending ? <span className="auth-submit-spinner" aria-hidden="true" /> : <i className="bi bi-arrow-up" aria-hidden="true" />}
          </button>
        </form>
        <div className="chat-composer-foot" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span>Enter to send · Shift + Enter for new line</span>
          <span>{draft.length}/2000</span>
        </div>
        <p className="chat-disclaimer" style={{ margin: '6px 0 0' }}>
          AI can make mistakes. Review job details before posting; never share passwords or sensitive personal information.
        </p>
      </div>
    </section>
  );
}
