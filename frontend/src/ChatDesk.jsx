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
  const feedRef = useRef(null);
  const endpoint = `/api/chat/${role.toLowerCase()}/messages`;

  useEffect(() => {
    let active = true;
    api(endpoint)
      .then((history) => { if (active) setMessages(history); })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [endpoint]);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [messages, sending]);

  async function sendMessage(event) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;
    setSending(true);
    setError('');
    try {
      const exchange = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify({ message })
      });
      setMessages((current) => [...current, exchange]);
      setDraft('');
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSending(false);
    }
  }

  const candidate = role === 'CANDIDATE';
  return (
    <section className="panel chat-desk" aria-label={`${candidate ? 'Career' : 'Hiring'} assistant`}>
      <header className="chat-desk-header">
        <div className="chat-assistant-mark" aria-hidden="true">S</div>
        <div>
          <p className="eyebrow">{candidate ? 'CAREER SUPPORT' : 'HIRING SUPPORT'}</p>
          <h2>{candidate ? 'Career assistant' : 'Recruiter assistant'}</h2>
          <p className="chat-assistant-status"><span /> Your private SmartHire chat</p>
        </div>
      </header>
      {error && <p className="notice error-notice" role="alert">{error}</p>}
      {loading ? <p className="empty-state" role="status">Loading your saved conversation…</p> : (
        <div className="chat-feed" ref={feedRef} aria-live="polite">
          {!messages.length && <div className="chat-welcome">
            <span className="chat-welcome-spark" aria-hidden="true">✦</span>
            <h3>{candidate ? 'What would you like help with?' : 'How can I help with your hiring work?'}</h3>
            <p>{candidate
              ? 'Ask for practical support with your resume, applications, or interview preparation.'
              : 'Get thoughtful support with job descriptions, structured interviews, and hiring operations.'}</p>
            <div className="chat-suggestions">
              {suggestions[role].map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => setDraft(suggestion)}>{suggestion}</button>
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
                <span className="chat-message-label"><span className="chat-mini-mark">S</span> SmartHire</span>
                <p>{exchange.assistantMessage}</p>
              </div>
            </article>
          ))}
          {sending && <div className="chat-message assistant-message chat-thinking" role="status">
            <span className="chat-message-label"><span className="chat-mini-mark">S</span> SmartHire</span>
            <p>Thinking through your question…</p>
          </div>}
        </div>
      )}
      <div className="chat-disclaimer">
        AI can make mistakes. Don’t share passwords or sensitive personal information.
      </div>
      <form className="chat-composer" onSubmit={sendMessage}>
        <label className="visually-hidden" htmlFor={`${role.toLowerCase()}-chat-input`}>Message SmartHire</label>
        <textarea
          id={`${role.toLowerCase()}-chat-input`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              void sendMessage();
            }
          }}
          placeholder={candidate ? 'Ask about your next career step…' : 'Ask about your hiring workflow…'}
          maxLength={2000}
          rows={2}
          disabled={loading || sending}
        />
        <button type="submit" className="chat-send-button" disabled={loading || sending || !draft.trim()} aria-label="Send message">
          {sending ? <span className="chat-send-spinner" aria-hidden="true" /> : <span aria-hidden="true">↑</span>}
        </button>
      </form>
      <div className="chat-composer-foot"><span>Enter to send · Shift + Enter for a new line</span><span>{draft.length}/2000</span></div>
    </section>
  );
}
