import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  ArrowUp, Bot, Check, ChevronDown, CircleHelp, Copy, FileText,
  Headphones, Menu, MessageSquare, Plus, ShieldCheck, Sparkles,
  ThumbsUp, UserRound, X
} from 'lucide-react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const STORAGE_KEY = 'jat-support-chat-v1';

const suggestions = [
  { icon: FileText, title: 'Returns & refunds', prompt: 'How do I return an item and get a refund?' },
  { icon: ShieldCheck, title: 'A-to-z Guarantee', prompt: 'What does the A-to-z Guarantee cover?' },
  { icon: Headphones, title: 'Contact support', prompt: 'How can I contact customer service?' },
];

function readSavedMessages() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function Message({ message, onCopy }) {
  const isAssistant = message.role === 'assistant';
  return (
    <article className={`message-row ${isAssistant ? 'assistant-row' : 'user-row'}`}>
      <div className={`avatar ${isAssistant ? 'bot-avatar' : 'user-avatar'}`}>
        {isAssistant ? <Sparkles size={17} /> : <UserRound size={17} />}
      </div>
      <div className="message-body">
        <div className="message-meta">
          <span>{isAssistant ? 'Jat Support' : 'You'}</span>
          {message.time && <time>{message.time}</time>}
        </div>
        <div className={`message-bubble ${isAssistant ? 'assistant-bubble' : 'user-bubble'}`}>
          {isAssistant
            ? <div className="markdown"><ReactMarkdown>{message.content}</ReactMarkdown></div>
            : <p>{message.content}</p>}
        </div>
        {isAssistant && message.sources?.length > 0 && (
          <div className="sources">
            <div className="sources-heading"><FileText size={13} /> Sources used</div>
            <div className="source-list">
              {message.sources.map((source, index) => (
                <span className="source-chip" key={`${source.documentName}-${index}`} title={`Similarity: ${(source.similarity * 100).toFixed(1)}%`}>
                  <FileText size={12} /> {source.documentName}
                </span>
              ))}
            </div>
          </div>
        )}
        {isAssistant && (
          <div className="message-actions">
            <button className="icon-button tiny" onClick={() => onCopy(message.content)} aria-label="Copy answer" title="Copy answer">
              <Copy size={14} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function App() {
  const [messages, setMessages] = useState(readSavedMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setError('Could not copy to clipboard in this browser.');
    }
  }

  function newChat() {
    setMessages([]);
    setInput('');
    setError('');
    setMenuOpen(false);
    localStorage.removeItem(STORAGE_KEY);
    inputRef.current?.focus();
  }

  async function sendMessage(value = input) {
    const userMsg = value.trim();
    if (!userMsg || loading) return;

    setInput('');
    setError('');
    const previousMessages = messages;
    const userMessage = {
      role: 'user',
      content: userMsg,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(current => [...current, userMessage]);
    setLoading(true);

    try {
      const history = previousMessages.map(message => ({
        role: message.role,
        content: message.content
      }));

      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMsg, history })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed (${response.status})`);
      }
      const answer = data.answer || data.assistant || data.asistant;
      if (!answer) throw new Error('The server returned an empty answer.');

      setMessages(current => [...current, {
        role: 'assistant',
        content: answer,
        sources: Array.isArray(data.sources) ? data.sources : [],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      setError(`${err.message}. Check that the backend is running and VITE_API_BASE_URL is correct.`);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Sparkles size={20} /></div>
          <div><strong>jat<span>support</span></strong><small>AI CUSTOMER CARE</small></div>
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <Plus size={17} /> New conversation
        </button>

        <div className="sidebar-section">
          <div className="section-label">YOUR ASSISTANT</div>
          <div className="assistant-card">
            <div className="assistant-card-icon"><Bot size={18} /></div>
            <div><strong>Customer support</strong><span>Knowledge-base assistant</span></div>
            <span className="online-dot" />
          </div>
        </div>

        <div className="sidebar-section sidebar-help">
          <div className="section-label">HERE TO HELP</div>
          <div className="help-note">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <p>Ask about orders, returns, refunds, payments, and more.</p>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-line"><ShieldCheck size={15} /> Your support conversation</div>
          <div className="profile">
            <div className="profile-avatar">J</div>
            <div><strong>Guest</strong><span>Customer</span></div>
            <ChevronDown size={16} className="profile-chevron" />
          </div>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div className="topbar-title"><span className="status-pulse" /> <strong>Support assistant</strong><span className="topbar-divider">/</span><span>Help center</span></div>
          </div>
          <div className="topbar-right">
            <span className="secure-label"><ShieldCheck size={15} /> Secure support</span>
            <button className="top-new-chat" onClick={newChat}><Plus size={15} /> New chat</button>
          </div>
        </header>

        <section className="chat-area" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-orb"><div className="orb-inner"><Sparkles size={28} /></div><span className="orb-spark spark-one">✦</span><span className="orb-spark spark-two">✧</span></div>
              <div className="eyebrow"><span /> ALWAYS HERE TO HELP</div>
              <h1>How can we make<br /><em>your day easier?</em></h1>
              <p className="welcome-copy">Hi Jat! I'm your support assistant. Ask me anything about your shopping experience and I'll help you find the right answer.</p>
              <div className="suggestion-heading">POPULAR TOPICS <span>Choose a topic to get started</span></div>
              <div className="suggestion-grid">
                {suggestions.map(({ icon: Icon, title, prompt }) => (
                  <button className="suggestion-card" key={title} onClick={() => sendMessage(prompt)}>
                    <span className="suggestion-icon"><Icon size={18} /></span>
                    <span><strong>{title}</strong><small>{prompt}</small></span>
                    <ArrowUp className="suggestion-arrow" size={16} />
                  </button>
                ))}
              </div>
              <div className="welcome-foot"><span className="tiny-stars">✧</span> Powered by your support knowledge base</div>
            </div>
          ) : (
            <div className="conversation">
              <div className="conversation-heading">
                <div><span className="eyebrow">YOUR CONVERSATION</span><h2>Let's figure it out.</h2></div>
                <button className="clear-button" onClick={newChat}><Plus size={14} /> Start fresh</button>
              </div>
              {messages.map((message, index) => <Message key={`${message.role}-${index}`} message={message} onCopy={copyText} />)}
              {loading && (
                <div className="message-row assistant-row">
                  <div className="avatar bot-avatar"><Sparkles size={17} /></div>
                  <div className="message-body"><div className="message-meta"><span>Jat Support</span><span className="thinking-label">Thinking</span></div>
                    <div className="typing-bubble"><i /><i /><i /></div>
                  </div>
                </div>
              )}
              {error && <div className="error-banner"><CircleHelp size={16} /><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
            </div>
          )}
        </section>

        {messages.length === 0 && error && <div className="empty-error">{error}</div>}

        <footer className="composer-wrap">
          <form className="composer" onSubmit={handleSubmit}>
            <div className="composer-leading"><MessageSquare size={18} /></div>
            <input
              ref={inputRef}
              value={input}
              onChange={event => setInput(event.target.value)}
              placeholder="Ask a question about your order, returns, payments..."
              aria-label="Message the support assistant"
              disabled={loading}
            />
            <button className={`send-button ${input.trim() ? 'send-ready' : ''}`} type="submit" disabled={!input.trim() || loading} aria-label="Send message">
              <ArrowUp size={19} />
            </button>
          </form>
          <div className="composer-caption"><span>AI responses may not always be perfect. Please verify important details.</span><span>Press <kbd>Enter</kbd> to send</span></div>
        </footer>
      </main>
      {copied && <div className="toast"><Check size={15} /> Copied to clipboard</div>}
    </div>
  );
}