import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const suggestions = {
  CANDIDATE: [
    'How can I improve my resume?',
    'Help me prepare for an interview',
    'How should I follow up after applying?'
  ],
  RECRUITER: [
    'Help me write an inclusive job description',
    'Suggest structured interview questions',
    'How can I improve my hiring process?'
  ]
};

export default function ChatDesk({ role }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [historyLoadFailed, setHistoryLoadFailed] = useState(false);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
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
        setMessages(history);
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
  }, [messages, sending]);

  async function sendMessage(event) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    try {
      const exchange = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify({ message }),
        signal: controller.signal
      });
      setMessages((current) => [...current, exchange]);
      setDraft('');
    } catch (reason) {
      setError(reason.message);
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
    }
  }

  function retryHistory() {
    setError('');
    setHistoryLoadFailed(false);
    setLoading(true);
    setHistoryAttempt((attempt) => attempt + 1);
  }

  const candidate = role === 'CANDIDATE';
  const assistantTitle = candidate ? 'Career assistant' : 'Hiring assistant';
  return (
    <section className="panel chat-desk" aria-label={assistantTitle}>
      <header className="chat-desk-header">
        <div className="chat-assistant-mark" aria-hidden="true"><span>S</span></div>
        <div className="chat-heading-copy">
          <p className="eyebrow">SMARTHIRE AI</p>
          <h2>{assistantTitle}</h2>
        </div>
        <div className="chat-engine-pill"><span /> Gemini <span className="chat-engine-private">· Private</span></div>
      </header>
      {error && <p className="notice error-notice" role="alert">{error}</p>}
      {loading ? (
        <div className="chat-loading" role="status">
          <span className="chat-loading-orbit" aria-hidden="true"><span /></span>
          <p>Loading your conversation</p>
        </div>
      ) : historyLoadFailed ? (
        <div className="chat-load-error" role="status">
          <span className="chat-load-error-mark" aria-hidden="true">!</span>
          <h3>Conversation unavailable</h3>
          <p>Your saved messages could not be loaded. Check your connection and try again.</p>
          <button type="button" className="secondary-button compact-button" onClick={retryHistory}>Try again</button>
        </div>
      ) : (
        <div className="chat-feed" ref={feedRef} role="log" aria-live="polite" aria-relevant="additions text">
          {!messages.length && <div className="chat-welcome">
            <div className="chat-welcome-spark" aria-hidden="true"><span>✦</span></div>
            <p className="chat-welcome-kicker">{candidate ? 'YOUR CAREER, WITH CLARITY' : 'YOUR HIRING, WITH CLARITY'}</p>
            <h3>{candidate ? 'What can I help you with?' : 'What are you hiring for?'}</h3>
            <p className="chat-welcome-copy">{candidate
              ? 'Get practical, personalized guidance for your next career step.'
              : 'Get thoughtful help with job posts, candidate review, and interviews.'}</p>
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
                  <span>{suggestion}</span><span className="chat-suggestion-arrow" aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>}
          {messages.map((exchange) => (
            <article className="chat-exchange" key={exchange.id}>
              <div className="chat-message user-message">
                <span className="chat-message-label">You</span>
                <p>{exchange.userMessage}</p>
              </div>
              <div className="chat-message assistant-message">
                <span className="chat-message-label"><span className="chat-mini-mark">S</span> SmartHire <span>· Gemini</span></span>
                <p>{exchange.assistantMessage}</p>
              </div>
            </article>
          ))}
          {sending && <div className="chat-thinking" role="status">
            <span className="chat-mini-mark">S</span>
            <span className="chat-thinking-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="visually-hidden">SmartHire is preparing a response</span>
          </div>}
        </div>
      )}
      <div className="chat-compose-area">
        <form className="chat-composer" onSubmit={sendMessage}>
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
          <button type="submit" className="chat-send-button" disabled={loading || sending || !draft.trim()} aria-label="Send message">
            {sending ? <span className="chat-send-spinner" aria-hidden="true" /> : <span aria-hidden="true">↑</span>}
          </button>
        </form>
        <div className="chat-composer-foot">
          <span>Enter to send <i /> Shift + Enter for a new line</span>
          <span>{draft.length}/2000</span>
        </div>
        <p className="chat-disclaimer">Gemini can make mistakes. Don’t share passwords or sensitive personal information.</p>
      </div>
    </section>
  );
}
