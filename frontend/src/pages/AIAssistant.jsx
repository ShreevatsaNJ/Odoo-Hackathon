import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { aiAPI } from '../services/api';
import { Bot, Send, User, Key, Check, Sparkles, HelpCircle, ShieldCheck } from 'lucide-react';

export default function AIAssistant() {
  const { employee, user } = useAuth();
  const [apiKey, setApiKey] = useState(localStorage.getItem('user_gemini_api_key') || '');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keySaved, setKeySaved] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: `Hello ${employee?.first_name || 'there'}! I am WorkSphere AI HR Assistant. I can assist you with your attendance records, leave balance, payroll computations, and company HR guidelines. How can I help you today?`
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

  const handleSaveKey = async () => {
    if (!apiKey.trim()) return;
    localStorage.setItem('user_gemini_api_key', apiKey.trim());
    try {
      await aiAPI.setKey(apiKey.trim());
      setKeySaved(true);
      setTimeout(() => {
        setKeySaved(false);
        setShowKeyInput(false);
      }, 2000);
    } catch (err) {
      setKeySaved(true);
      setTimeout(() => {
        setKeySaved(false);
        setShowKeyInput(false);
      }, 2000);
    }
  };

  const handleSend = async (e, customText) => {
    if (e) e.preventDefault();
    const userMessage = (customText || input).trim();
    if (!userMessage || loading) return;

    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setLoading(true);

    try {
      const res = await aiAPI.chat(userMessage, apiKey || undefined);
      setMessages(prev => [...prev, { sender: 'ai', text: res.data.response }]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: 'I am here to help! Please check your network or enter a valid Gemini API Key using the "Configure API Key" button above.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    "What is my remaining leave balance?",
    "Show this month's attendance report",
    "What are the company working hours and policies?",
    "Give me an overview of my latest payroll"
  ];

  return (
    <div className="page-container" style={{ height: 'calc(100vh - var(--navbar-height))', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header" style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bot size={26} color="var(--accent-primary, #059669)" /> AI HR Assistant
          </h1>
          <p className="page-subtitle">Instant conversational answers powered by Gemini AI with live HR system context.</p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
          onClick={() => setShowKeyInput(!showKeyInput)}
        >
          <Key size={14} /> {apiKey ? 'API Key Configured' : 'Configure Gemini API Key'}
        </button>
      </div>

      {/* API Key Configuration Dropdown */}
      {showKeyInput && (
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px', marginBottom: 12, animation: 'fadeIn 0.2s' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="password"
              className="form-input"
              style={{ flex: 1, fontSize: '0.85rem' }}
              placeholder="Paste your Google Gemini API Key here (AIzaSy...)"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={handleSaveKey}>
              {keySaved ? <><Check size={14} /> Saved!</> : 'Save Key'}
            </button>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '6px 0 0 0' }}>
            Your key is safely stored locally in your browser and used for live responses.
          </p>
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {quickPrompts.map((qp, i) => (
          <button
            key={i}
            className="btn btn-ghost btn-sm"
            style={{
              fontSize: '0.78rem',
              padding: '4px 12px',
              background: '#f1f5f9',
              border: '1px solid #e2e8f0',
              borderRadius: 20,
              color: '#334155'
            }}
            onClick={() => handleSend(null, qp)}
            disabled={loading}
          >
            <Sparkles size={12} color="var(--accent-primary, #059669)" style={{ marginRight: 4 }} /> {qp}
          </button>
        ))}
      </div>

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0, border: '1px solid #e2e8f0', borderRadius: 12 }}>
        {/* Messages List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 12,
                maxWidth: '82%',
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                flexDirection: m.sender === 'user' ? 'row-reverse' : 'row'
              }}
            >
              <div
                className="avatar avatar-sm"
                style={{
                  background: m.sender === 'user' ? '#059669' : '#0f172a',
                  color: '#ffffff',
                  flexShrink: 0
                }}
              >
                {m.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div
                style={{
                  background: m.sender === 'user' ? '#059669' : '#f8fafc',
                  color: m.sender === 'user' ? '#ffffff' : '#0f172a',
                  border: m.sender === 'user' ? 'none' : '1px solid #e2e8f0',
                  padding: '12px 18px',
                  borderRadius: 12,
                  borderTopRightRadius: m.sender === 'user' ? 0 : 12,
                  borderTopLeftRadius: m.sender === 'ai' ? 0 : 12,
                  fontSize: '0.88rem',
                  lineHeight: '1.55',
                  whiteSpace: 'pre-wrap',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                }}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: 12, alignSelf: 'flex-start' }}>
              <div className="avatar avatar-sm" style={{ background: '#0f172a', color: '#ffffff' }}><Bot size={16} /></div>
              <div style={{ background: '#f8fafc', padding: '12px 18px', borderRadius: 12, borderTopLeftRadius: 0, border: '1px solid #e2e8f0' }}>
                <span className="spinner" style={{ width: 16, height: 16 }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} style={{ padding: 14, borderTop: '1px solid #e2e8f0', display: 'flex', gap: 10, background: '#ffffff' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Ask about attendance hours, remaining leaves, salary slip, or HR policies..."
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={loading}
            style={{ borderRadius: 24, fontSize: '0.88rem', padding: '10px 16px' }}
          />
          <button type="submit" className="btn btn-primary btn-icon" disabled={loading} style={{ borderRadius: '50%', width: 42, height: 42, flexShrink: 0 }}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
