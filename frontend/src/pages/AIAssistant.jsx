import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { aiAPI } from '../services/api';
import { Bot, Send, User } from 'lucide-react';

export default function AIAssistant() {
  const { employee } = useAuth();
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello ${employee?.first_name || 'there'}! I am Dayflow AI. How can I help you with your attendance, leaves, payroll, or company policies today?`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setLoading(true);

    try {
      const res = await aiAPI.chat(userMessage);
      setMessages(prev => [...prev, { sender: 'ai', text: res.data.response }]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: 'Sorry, I encountered an error. Please verify the Gemini API key is configured.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ height: 'calc(100vh - var(--navbar-height))', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <h1><Bot size={28} /> AI HR Assistant</h1>
      </div>

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        {/* Messages List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 12,
                maxWidth: '80%',
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                flexDirection: m.sender === 'user' ? 'row-reverse' : 'row'
              }}
            >
              <div
                className="avatar avatar-sm"
                style={{
                  background: m.sender === 'user' ? 'var(--accent-secondary)' : 'var(--accent-gradient)',
                  flexShrink: 0
                }}
              >
                {m.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div
                style={{
                  background: m.sender === 'user' ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  padding: '12px 18px',
                  borderRadius: 'var(--radius-md)',
                  borderTopRightRadius: m.sender === 'user' ? 0 : 'var(--radius-md)',
                  borderTopLeftRadius: m.sender === 'ai' ? 0 : 'var(--radius-md)',
                  fontSize: '0.9rem',
                  lineHeight: '1.5',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: 12, alignSelf: 'flex-start' }}>
              <div className="avatar avatar-sm"><Bot size={16} /></div>
              <div style={{ background: 'var(--bg-elevated)', padding: '12px 18px', borderRadius: 'var(--radius-md)', borderTopLeftRadius: 0 }}>
                <span className="spinner" style={{ width: 16, height: 16 }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} style={{ padding: 16, borderTop: '1px solid var(--border-default)', display: 'flex', gap: 12, background: 'var(--bg-secondary)' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Ask about your attendance, remaining leaves, salary details..."
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={loading}
            style={{ borderRadius: 'var(--radius-full)' }}
          />
          <button type="submit" className="btn btn-primary btn-icon" disabled={loading} style={{ borderRadius: 'var(--radius-full)' }}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
