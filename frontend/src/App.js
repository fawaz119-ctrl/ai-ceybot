// App.js — CeylonBank Virtual Banking Assistant (Voice-Enhanced)
// ─────────────────────────────────────────────────────────────────
// VOICE FEATURES (all new code marked with ── VOICE ──):
//   1. Speech-to-Text   : MicButton + useSpeechRecognition hook
//   2. Text-to-Speech   : useSpeechSynthesis hook + SpeakerButton
//   3. UI Enhancements  : Pulse/wave animation + Listening indicator
//   4. Error Handling   : Permission denial, unsupported browser, silence
//   5. Accessibility    : keyboard nav, aria-labels, mobile responsive
//
// READ ALOUD FEATURE (marked with ── READ ALOUD ──):
//   • Per-message 🔊 button on every bot reply
//   • Click to speak that message; click again (or another) to stop
//   • No auto-speak — user always initiates playback
//   • Speaking animation on the active button while audio plays
// ─────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import MessageRenderer from './components/MessageRenderer';
import { sendMessage } from './utils/api';

// ── Icons ────────────────────────────────────────────────────────
const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"></line>
    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);

const BankIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L2 7v1h20V7L12 2zM4 10v7H2v2h20v-2h-2v-7h-2v7h-4v-7h-2v7H8v-7H4z"/>
  </svg>
);

const ClearIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1 4 1 10 7 10"></polyline>
    <path d="M3.51 15a9 9 0 1 0 .49-3.1"></path>
  </svg>
);

// ── VOICE: Microphone Icon ────────────────────────────────────────
// Renders a standard microphone SVG used inside the MicButton
const MicIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="2" width="6" height="11" rx="3" />
    <path d="M19 10a7 7 0 0 1-14 0" />
    <line x1="12" y1="19" x2="12" y2="22" />
    <line x1="8" y1="22" x2="16" y2="22" />
  </svg>
);

// ── VOICE: Speaker Icon ───────────────────────────────────────────
// Renders speaker ON or OFF icon for the TTS toggle button
const SpeakerIcon = ({ muted, size = 16 }) => muted ? (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" y1="9" x2="17" y2="15" />
    <line x1="17" y1="9" x2="23" y2="15" />
  </svg>
) : (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

// ── READ ALOUD: Read Aloud Button ────────────────────────────────
// Appears beneath each bot message bubble.
// Props:
//   msgId      — unique ID of this message
//   text       — plain text to be spoken
//   speakingId — ID of the message currently being spoken (or null)
//   onSpeak    — (msgId, text) → void  called when user clicks to play
//   onStop     — () → void  called when user clicks to stop
function ReadAloudButton({ msgId, text, speakingId, onSpeak, onStop }) {
  // This message is the one currently playing
  const isActive = speakingId === msgId;

  const handleClick = () => {
    if (isActive) {
      // Already playing → stop
      onStop();
    } else {
      // Start speaking this message (stops any previous one automatically)
      onSpeak(msgId, text);
    }
  };

  return (
    <button
      onClick={handleClick}
      aria-label={isActive ? 'Stop reading aloud' : 'Read message aloud'}
      title={isActive ? 'Click to stop' : 'Read aloud'}
      // ── READ ALOUD: button styles ──
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        marginTop: '8px',
        padding: '3px 10px 3px 8px',
        borderRadius: '20px',
        border: isActive ? '1px solid #0ea5e9' : '1px solid #d1d5db',
        background: isActive
          ? 'linear-gradient(135deg, #e0f2fe, #f0f9ff)'
          : 'transparent',
        color: isActive ? '#0369a1' : '#9ca3af',
        fontSize: '11px',
        fontWeight: '500',
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        letterSpacing: '0.2px',
        // Subtle glow on the active button while speaking
        boxShadow: isActive ? '0 0 0 3px rgba(14,165,233,0.12)' : 'none',
      }}
      // Hover: reveal colour even when inactive
      onMouseEnter={e => {
        if (!isActive) {
          e.currentTarget.style.borderColor = '#93c5fd';
          e.currentTarget.style.color = '#3b82f6';
          e.currentTarget.style.background = '#f0f9ff';
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          e.currentTarget.style.borderColor = '#d1d5db';
          e.currentTarget.style.color = '#9ca3af';
          e.currentTarget.style.background = 'transparent';
        }
      }}
    >
      {/* ── READ ALOUD: animated wave bars shown only while speaking ── */}
      {isActive ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', height: '12px' }}>
          {[0.5, 1, 0.7, 0.9, 0.6].map((h, i) => (
            <span key={i} style={{
              display: 'inline-block',
              width: '2.5px',
              borderRadius: '2px',
              background: '#0ea5e9',
              height: `${h * 11}px`,
              // Staggered wave animation
              animation: `readAloudWave 0.7s ${i * 0.1}s ease-in-out infinite alternate`,
            }} />
          ))}
        </span>
      ) : (
        // Static speaker icon when not playing
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        </svg>
      )}
      <span>{isActive ? 'Stop' : 'Read aloud'}</span>
    </button>
  );
}

// ── Welcome Screen ───────────────────────────────────────────────
const QUICK_SUGGESTIONS = [
  { label: "💰 Account Balance", value: "Check my account balance" },
  { label: "📋 Transactions", value: "Show recent transactions" },
  { label: "💸 Transfer Money", value: "How do I transfer money?" },
  { label: "💳 Card Support", value: "I need help with my card" },
  { label: "🏠 Loan Options", value: "Tell me about loan options" },
  { label: "📈 FD Rates", value: "What are your fixed deposit rates?" },
  { label: "🏦 Open Account", value: "How do I open a new account?" },
  { label: "📍 Find Branch", value: "Find nearest branch" },
  { label: "🔐 Reset Password", value: "I forgot my internet banking password" },
  { label: "❓ FAQs", value: "Show banking FAQs" }
];

// ── Chat Message Bubble ──────────────────────────────────────────
// ── READ ALOUD: ChatMessage now accepts voice-playback props ─────
// speakingId, onSpeak, onStop are passed down from App state.
function ChatMessage({ msg, speakingId, onSpeak, onStop }) {
  const isBot = msg.role === 'bot';

  // ── READ ALOUD: build the clean plain-text version of this message
  // for TTS (strips markdown bold markers and HTML tags).
  const plainText = isBot && msg.response?.message
    ? msg.response.message
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/\n+/g, '. ')
        .trim()
    : '';

  return (
    <div style={{
      display: 'flex',
      justifyContent: isBot ? 'flex-start' : 'flex-end',
      marginBottom: '16px',
      alignItems: 'flex-start',
      gap: '8px'
    }}>
      {isBot && (
        <div style={{
          width: '32px', height: '32px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #1a4480, #0ea5e9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, marginTop: '2px'
        }}>
          <span style={{ fontSize: '16px' }}>🏦</span>
        </div>
      )}
      <div style={{
        maxWidth: '78%',
        background: isBot ? '#fff' : 'linear-gradient(135deg, #1a4480, #0ea5e9)',
        color: isBot ? '#1f2937' : '#fff',
        borderRadius: isBot ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
        padding: '12px 16px',
        boxShadow: '0 1px 6px rgba(0,0,0,0.08)',
        border: isBot ? '1px solid #e5e7eb' : 'none'
      }}>
        {isBot && msg.response ? (
          <MessageRenderer response={msg.response} />
        ) : (
          <div style={{ fontSize: '14px', lineHeight: '1.5' }}>{msg.text}</div>
        )}
        {isBot && msg.response?.suggestions && (
          <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {msg.response.suggestions.map((s, i) => (
              <button key={i} onClick={() => msg.onSuggestion(s)}
                style={{
                  background: '#eff6ff', border: '1px solid #bfdbfe',
                  borderRadius: '20px', padding: '4px 10px', fontSize: '11px',
                  color: '#1d4ed8', cursor: 'pointer', fontWeight: '500',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.target.style.background = '#1a4480'; e.target.style.color = '#fff'; }}
                onMouseLeave={e => { e.target.style.background = '#eff6ff'; e.target.style.color = '#1d4ed8'; }}
              >{s}</button>
            ))}
          </div>
        )}

        {/* ── READ ALOUD: timestamp row + Read Aloud button ── */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '6px',
          gap: '8px',
          flexWrap: 'wrap',
        }}>
          <div style={{ fontSize: '10px', color: isBot ? '#9ca3af' : 'rgba(255,255,255,0.65)' }}>
            {new Date(msg.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </div>
          {/* Show Read Aloud button only on bot messages with readable text */}
          {isBot && plainText && (
            <ReadAloudButton
              msgId={msg.id}
              text={plainText}
              speakingId={speakingId}
              onSpeak={onSpeak}
              onStop={onStop}
            />
          )}
        </div>
      </div>
      {!isBot && (
        <div style={{
          width: '32px', height: '32px', borderRadius: '50%',
          background: '#e5e7eb', display: 'flex', alignItems: 'center',
          justifyContent: 'center', flexShrink: 0, marginTop: '2px',
          fontSize: '16px'
        }}>👤</div>
      )}
    </div>
  );
}

// ── Typing Indicator ─────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%',
        background: 'linear-gradient(135deg, #1a4480, #0ea5e9)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <span style={{ fontSize: '16px' }}>🏦</span>
      </div>
      <div style={{
        background: '#fff', border: '1px solid #e5e7eb', borderRadius: '4px 16px 16px 16px',
        padding: '12px 16px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
        display: 'flex', gap: '5px', alignItems: 'center'
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: '7px', height: '7px', borderRadius: '50%', background: '#93c5fd',
            animation: `bounce 1.2s ${i * 0.2}s infinite`
          }} />
        ))}
      </div>
    </div>
  );
}

// ── VOICE: Speech Recognition Hook ───────────────────────────────
// Encapsulates all Web Speech API (SpeechRecognition) logic.
// Returns: { isListening, isSupported, transcript, startListening, stopListening, error }
function useSpeechRecognition({ onResult, onError }) {
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    // Check browser support for SpeechRecognition (Chrome/Edge use webkit prefix)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }
    setIsSupported(true);

    // Instantiate and configure the recognition object
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';          // English language recognition
    recognition.continuous = false;       // Stop after first utterance
    recognition.interimResults = false;   // Only return final results
    recognition.maxAlternatives = 1;      // Top result only

    // Called when speech is successfully transcribed
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      if (transcript) {
        onResult(transcript); // Bubble transcribed text up to App
      }
      setIsListening(false);
    };

    // Called when recognition ends (silence / timeout / manual stop)
    recognition.onend = () => {
      setIsListening(false);
    };

    // Called on recognition errors
    recognition.onerror = (event) => {
      setIsListening(false);
      let message = 'Voice recognition error.';
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        message = 'Microphone access denied. Please allow microphone permission in your browser settings.';
      } else if (event.error === 'no-speech') {
        message = 'No speech detected. Please try again and speak clearly.';
      } else if (event.error === 'audio-capture') {
        message = 'No microphone found. Please connect a microphone and try again.';
      } else if (event.error === 'network') {
        message = 'Network error during voice recognition. Please check your connection.';
      }
      onError(message);
    };

    recognitionRef.current = recognition;

    // Cleanup on unmount
    return () => {
      recognition.abort();
    };
  }, []); // eslint-disable-line

  // Start listening — requests mic permission implicitly
  const startListening = useCallback(() => {
    if (!recognitionRef.current || isListening) return;
    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (err) {
      // Recognition may already be active; gracefully ignore
      console.warn('SpeechRecognition start error:', err);
    }
  }, [isListening]);

  // Manually stop listening
  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, [isListening]);

  return { isListening, isSupported, startListening, stopListening };
}

// ── VOICE: Text-to-Speech Hook ────────────────────────────────────
// Wraps the browser SpeechSynthesis API.
// onEnd (optional): called when speech finishes naturally
// Returns: { speak, cancel, isSpeaking }
function useSpeechSynthesis({ onEnd } = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Speak the given text aloud using a natural-sounding voice
  const speak = useCallback((text) => {
    if (!window.speechSynthesis) return;

    // Cancel any currently playing speech before starting new one
    window.speechSynthesis.cancel();

    // Strip markdown bold markers (**text**) and HTML tags for cleaner TTS output
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\n+/g, '. ')
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-US';   // English voice
    utterance.rate = 0.95;       // Slightly slower than default for clarity
    utterance.pitch = 1.05;      // Slightly higher pitch for friendly tone
    utterance.volume = 1.0;      // Full volume

    // Prefer a natural-sounding female voice when available
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      v.lang.startsWith('en') && (v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Google US English'))
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      // ── READ ALOUD: notify caller so speakingId can be cleared ──
      if (typeof onEnd === 'function') onEnd();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      if (typeof onEnd === 'function') onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }, [onEnd]); // eslint-disable-line

  // Stop any ongoing speech
  const cancel = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return { speak, cancel, isSpeaking };
}

// ── VOICE: Microphone Button ──────────────────────────────────────
// The animated mic button placed in the input area.
// Shows pulse/wave animation while listening.
function MicButton({ isListening, isSupported, onClick, disabled }) {
  if (!isSupported) return null; // Hide entirely if browser doesn't support STT

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
      title={isListening ? 'Tap to stop' : 'Tap to speak'}
      // Keyboard: Space / Enter handled via standard button behaviour
      style={{
        flexShrink: 0,
        width: '36px',
        height: '36px',
        borderRadius: '8px',
        border: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        position: 'relative',
        // Active state: red pulsing; Idle: blue-grey
        background: isListening
          ? 'linear-gradient(135deg, #ef4444, #dc2626)'
          : 'linear-gradient(135deg, #64748b, #475569)',
        color: '#fff',
        transition: 'all 0.2s',
        // Pulse ring animation while actively listening
        animation: isListening ? 'micPulse 1s ease-in-out infinite' : 'none',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <MicIcon size={16} />
      {/* Outer pulse ring shown only while listening */}
      {isListening && (
        <span style={{
          position: 'absolute',
          inset: '-4px',
          borderRadius: '10px',
          border: '2px solid #ef4444',
          animation: 'micRing 1s ease-out infinite',
          pointerEvents: 'none',
        }} />
      )}
    </button>
  );
}

// ── VOICE: Listening Status Bar ───────────────────────────────────
// A slim animated bar shown below the input area during voice recording.
function ListeningBar({ isListening }) {
  if (!isListening) return null;
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      background: 'linear-gradient(90deg, #fef2f2, #fff5f5)',
      borderTop: '1px solid #fecaca',
      animation: 'fadeIn 0.2s ease',
    }}>
      {/* Animated sound-wave bars */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '16px' }}>
        {[0.6, 1, 0.7, 0.9, 0.5, 0.8, 0.6].map((h, i) => (
          <div key={i} style={{
            width: '3px',
            borderRadius: '2px',
            background: '#ef4444',
            height: `${h * 14}px`,
            animation: `soundWave 0.8s ${i * 0.08}s ease-in-out infinite alternate`,
          }} />
        ))}
      </div>
      <span style={{ fontSize: '12px', color: '#dc2626', fontWeight: '600', letterSpacing: '0.3px' }}>
        Listening…
      </span>
      <span style={{ fontSize: '11px', color: '#ef4444', marginLeft: 'auto', opacity: 0.75 }}>
        Speak your banking query
      </span>
    </div>
  );
}

// ── VOICE: Speaker Toggle Button ──────────────────────────────────
// Placed in the header to toggle bot voice replies on/off.
function SpeakerButton({ speakerOn, onToggle, isSpeaking }) {
  return (
    <button
      onClick={onToggle}
      aria-label={speakerOn ? 'Mute bot voice' : 'Enable bot voice'}
      title={speakerOn ? 'Voice ON – click to mute' : 'Voice OFF – click to enable'}
      style={{
        background: speakerOn
          ? 'rgba(14, 165, 233, 0.25)'
          : 'rgba(255,255,255,0.1)',
        border: speakerOn
          ? '1px solid rgba(14,165,233,0.5)'
          : '1px solid rgba(255,255,255,0.2)',
        color: '#fff',
        borderRadius: '8px',
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s',
        // Subtle glow when actively speaking
        boxShadow: isSpeaking ? '0 0 8px rgba(14,165,233,0.6)' : 'none',
        animation: isSpeaking ? 'speakerGlow 1.5s ease-in-out infinite' : 'none',
      }}
    >
      <SpeakerIcon muted={!speakerOn} size={15} />
    </button>
  );
}

// ── VOICE: Error Toast ────────────────────────────────────────────
// Transient error notification for voice-specific errors
function VoiceErrorToast({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#1f2937',
      color: '#fff',
      padding: '10px 18px',
      borderRadius: '10px',
      fontSize: '13px',
      maxWidth: '340px',
      textAlign: 'center',
      boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      animation: 'slideInUp 0.25s ease',
    }}>
      <span>🎤</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={onDismiss}
        aria-label="Dismiss voice error"
        style={{
          background: 'none', border: 'none', color: '#9ca3af',
          cursor: 'pointer', fontSize: '16px', lineHeight: 1,
          flexShrink: 0,
        }}
      >×</button>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId] = useState(() => {
    try {
      const existing = window.localStorage.getItem('ceylonbank_session_id');
      if (existing) return existing;
      const fresh = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
      window.localStorage.setItem('ceylonbank_session_id', fresh);
      return fresh;
    } catch {
      return 'sess_' + Date.now();
    }
  });
  const [isOnline, setIsOnline] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ── VOICE: State ──────────────────────────────────────────────
  // speakerOn  : whether TTS is enabled (default ON for first-time visitors)
  // voiceError : current voice-related error message (shown in toast)
  const [speakerOn, setSpeakerOn] = useState(true);
  const [voiceError, setVoiceError] = useState('');

  // ── READ ALOUD: track which message is currently being spoken ──
  // null = nothing playing; msgId = that message's audio is active
  const [speakingMsgId, setSpeakingMsgId] = useState(null);

  // ── VOICE: TTS Hook ───────────────────────────────────────────
  // Pass onEnd so speakingMsgId auto-resets when speech finishes naturally
  const { speak, cancel: cancelSpeech, isSpeaking } = useSpeechSynthesis({
    onEnd: () => setSpeakingMsgId(null),
  });

  // ── VOICE: STT Hook ───────────────────────────────────────────
  // onResult: fill input field with recognised text, then auto-send
  // onError : surface error in toast notification
  const { isListening, isSupported: micSupported, startListening, stopListening } =
    useSpeechRecognition({
      onResult: (transcript) => {
        // Auto-fill input and immediately send the recognised text
        setInputValue(transcript);
        // Use a tiny delay so the state updates before handleSend reads it
        setTimeout(() => handleSendRef.current(transcript), 80);
      },
      onError: (msg) => {
        setVoiceError(msg);
        // Auto-dismiss error after 5 s
        setTimeout(() => setVoiceError(''), 5000);
      },
    });

  // ── VOICE: Toggle mic ─────────────────────────────────────────
  // If already listening → stop; otherwise start
  const handleMicClick = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // ── VOICE: Toggle speaker ─────────────────────────────────────
  const handleSpeakerToggle = useCallback(() => {
    if (speakerOn) {
      cancelSpeech(); // Stop any in-progress speech when muting
      setSpeakingMsgId(null);
    }
    setSpeakerOn(prev => !prev);
  }, [speakerOn, cancelSpeech]);

  // ── READ ALOUD: Play a specific bot message on demand ─────────
  // Called when user clicks the 🔊 Read Aloud button on a message.
  // Stops any currently playing audio first, then starts the new one.
  const handleReadAloud = useCallback((msgId, text) => {
    // Cancel whatever is currently speaking
    cancelSpeech();
    // Set the active message ID so the button shows the animated state
    setSpeakingMsgId(msgId);
    // Speak the text; onEnd (wired in useSpeechSynthesis) will clear speakingMsgId
    speak(text);
  }, [cancelSpeech, speak]);

  // ── READ ALOUD: Stop speaking (user clicked Stop on active button) ──
  const handleStopAloud = useCallback(() => {
    cancelSpeech();
    setSpeakingMsgId(null);
  }, [cancelSpeech]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages, isTyping]);

  // Preload voices on first interaction (Chrome requires this)
  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices(); // Refresh voice list
      };
    }
  }, []);

  // Initial welcome message
  useEffect(() => {
    setTimeout(() => {
      addBotMessage({
        type: 'greeting',
        message: "Hello! 👋 Welcome to **CeylonBank Virtual Assistant**.\n\nI'm here to help you with all your banking needs. Please select a service below or type your query:",
        suggestions: QUICK_SUGGESTIONS.map(s => s.label)
      });
    }, 500);
  }, []); // eslint-disable-line

  const addBotMessage = useCallback((response, onSuggestion) => {
    setMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      role: 'bot',
      response,
      text: response.message,
      timestamp: new Date().toISOString(),
      onSuggestion: onSuggestion || (() => {})
    }]);
    // ── READ ALOUD: No auto-speak here — user triggers playback
    // via the 🔊 Read Aloud button on each message bubble.
  }, []); // eslint-disable-line

  const handleSend = useCallback(async (text) => {
    const msg = (text || inputValue).trim();
    if (!msg) return;

    // Map quick suggestion labels to their values
    const suggestion = QUICK_SUGGESTIONS.find(s => s.label === msg);
    const actualMsg = suggestion ? suggestion.value : msg;

    // Add user message
    setMessages(prev => [...prev, {
      id: Date.now(),
      role: 'user',
      text: actualMsg,
      timestamp: new Date().toISOString()
    }]);
    setInputValue('');
    setIsTyping(true);

    // ── VOICE: Stop any ongoing speech when user sends a new message ──
    cancelSpeech();
    setSpeakingMsgId(null);

    try {
      const response = await sendMessage(actualMsg, sessionId);
      setIsTyping(false);
      addBotMessage(response, (suggText) => handleSendRef.current(suggText));
    } catch (err) {
      setIsTyping(false);
      setIsOnline(false);
      addBotMessage({
        type: 'error',
        message: "⚠️ I'm having trouble connecting right now. Please try again or call **1900** for immediate assistance.",
        suggestions: ["Try Again", "Call 1900"]
      }, (t) => handleSendRef.current(t));
    }
  }, [inputValue, sessionId, addBotMessage, cancelSpeech]); // eslint-disable-line

  // Stable ref to handleSend so STT callback always calls the latest version
  // without needing it as a dependency (avoids stale closure)
  const handleSendRef = useRef(handleSend);
  useEffect(() => { handleSendRef.current = handleSend; }, [handleSend]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    cancelSpeech(); // Stop TTS on chat clear
    setMessages([]);
    setTimeout(() => {
      addBotMessage({
        type: 'greeting',
        message: "Chat cleared! How can I help you with your banking needs today?",
        suggestions: QUICK_SUGGESTIONS.map(s => s.label)
      });
    }, 100);
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f0f4f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .chat-window { animation: slideIn 0.3s ease; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        textarea:focus { outline: none; }
        button:focus { outline: 2px solid #0ea5e9; outline-offset: 2px; }

        /* ── READ ALOUD: wave bars animation on the active button ── */
        @keyframes readAloudWave {
          from { transform: scaleY(0.25); opacity: 0.6; }
          to   { transform: scaleY(1);    opacity: 1; }
        }

        /* ── VOICE: Mic button pulse ring animation ── */
        @keyframes micPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
          50%       { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
        }

        /* ── VOICE: Expanding ring around mic button when listening ── */
        @keyframes micRing {
          0%   { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.5); }
        }

        /* ── VOICE: Sound-wave bar animation ── */
        @keyframes soundWave {
          from { transform: scaleY(0.3); }
          to   { transform: scaleY(1); }
        }

        /* ── VOICE: Speaker glow when actively speaking ── */
        @keyframes speakerGlow {
          0%, 100% { box-shadow: 0 0 4px rgba(14,165,233,0.4); }
          50%       { box-shadow: 0 0 12px rgba(14,165,233,0.8); }
        }

        /* ── VOICE: Toast slide-in animation ── */
        @keyframes slideInUp {
          from { opacity: 0; transform: translateX(-50%) translateY(12px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }

        /* ── VOICE: Listening bar fade-in ── */
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>

      {/* ── VOICE: Error Toast (mic permission denied, no-speech, etc.) ── */}
      <VoiceErrorToast message={voiceError} onDismiss={() => setVoiceError('')} />

      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: '16px',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0c4a6e 100%)'
      }}>
        <div className="chat-window" style={{
          width: '100%', maxWidth: '780px',
          background: '#f8fafc', borderRadius: '20px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
          display: 'flex', flexDirection: 'column',
          height: '90vh', maxHeight: '820px', overflow: 'hidden'
        }}>

          {/* Header — original design preserved; SpeakerButton added ─── */}
          <div style={{
            background: 'linear-gradient(135deg, #1a4480, #0369a1)',
            padding: '16px 20px', display: 'flex',
            alignItems: 'center', justifyContent: 'space-between',
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px',
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid rgba(255,255,255,0.25)'
              }}>
                <BankIcon />
              </div>
              <div>
                <div style={{ fontWeight: '700', fontSize: '16px', color: '#fff', letterSpacing: '0.3px' }}>
                  CeylonBank Assistant
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                  <div style={{
                    width: '7px', height: '7px', borderRadius: '50%',
                    background: isOnline ? '#4ade80' : '#f87171',
                    boxShadow: isOnline ? '0 0 5px #4ade80' : 'none'
                  }} />
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>
                    {isOnline ? 'Virtual Assistant · Online 24/7' : 'Reconnecting...'}
                  </span>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{
                background: 'rgba(255,255,255,0.12)', borderRadius: '20px',
                padding: '4px 10px', fontSize: '11px', color: 'rgba(255,255,255,0.85)',
                border: '1px solid rgba(255,255,255,0.2)'
              }}>
                📞 Hotline: 1900
              </span>

              {/* ── VOICE: Speaker toggle in header ── */}
              <SpeakerButton
                speakerOn={speakerOn}
                onToggle={handleSpeakerToggle}
                isSpeaking={isSpeaking}
              />

              <button onClick={clearChat} title="Clear chat"
                style={{
                  background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
                  color: '#fff', borderRadius: '8px', width: '32px', height: '32px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                }}>
                <ClearIcon />
              </button>
            </div>
          </div>

          {/* Messages area — unchanged ─────────────────────────────── */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '20px',
            display: 'flex', flexDirection: 'column'
          }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', marginTop: '40px', color: '#9ca3af' }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>🏦</div>
                <div style={{ fontSize: '14px' }}>Starting your banking assistant...</div>
              </div>
            )}
            {messages.map(msg => (
              <ChatMessage
                key={msg.id}
                msg={{ ...msg, onSuggestion: (s) => handleSend(s) }}
                speakingId={speakingMsgId}
                onSpeak={handleReadAloud}
                onStop={handleStopAloud}
              />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick suggestions strip — unchanged ───────────────────── */}
          <div style={{
            borderTop: '1px solid #e5e7eb', padding: '10px 16px',
            display: 'flex', gap: '6px', overflowX: 'auto', flexShrink: 0,
            background: '#fff'
          }}>
            {QUICK_SUGGESTIONS.slice(0, 5).map((s, i) => (
              <button key={i} onClick={() => handleSend(s.value)}
                style={{
                  flexShrink: 0, background: '#f0f7ff', border: '1px solid #bfdbfe',
                  borderRadius: '20px', padding: '5px 12px', fontSize: '12px',
                  color: '#1d4ed8', cursor: 'pointer', fontWeight: '500', whiteSpace: 'nowrap',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.target.style.background = '#1a4480'; e.target.style.color = '#fff'; }}
                onMouseLeave={e => { e.target.style.background = '#f0f7ff'; e.target.style.color = '#1d4ed8'; }}
              >{s.label}</button>
            ))}
          </div>

          {/* ── VOICE: Listening indicator bar (shown when mic is active) ── */}
          <ListeningBar isListening={isListening} />

          {/* Input area — MicButton added between textarea and SendButton ── */}
          <div style={{
            padding: '14px 16px', background: '#fff',
            borderTop: '1px solid #e5e7eb', flexShrink: 0
          }}>
            <div style={{
              display: 'flex', gap: '10px', alignItems: 'flex-end',
              background: '#f8fafc', borderRadius: '12px',
              border: isListening ? '2px solid #ef4444' : '2px solid #e5e7eb',
              padding: '8px 12px',
              transition: 'border-color 0.2s'
            }}
              onFocusCapture={e => { if (!isListening) e.currentTarget.style.borderColor = '#0ea5e9'; }}
              onBlurCapture={e => { if (!isListening) e.currentTarget.style.borderColor = '#e5e7eb'; }}
            >
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? '🎤 Listening — speak your query…' : "Type your banking query… (e.g. 'Check my balance')"}
                rows={1}
                style={{
                  flex: 1, border: 'none', background: 'transparent',
                  resize: 'none', fontSize: '14px', color: '#1f2937',
                  lineHeight: '1.5', maxHeight: '100px', overflowY: 'auto',
                  fontFamily: 'inherit'
                }}
              />

              {/* ── VOICE: Microphone button ── */}
              <MicButton
                isListening={isListening}
                isSupported={micSupported}
                onClick={handleMicClick}
                disabled={isTyping}
              />

              <button
                onClick={() => handleSend()}
                disabled={!inputValue.trim() || isTyping}
                style={{
                  flexShrink: 0, width: '36px', height: '36px', borderRadius: '8px',
                  background: inputValue.trim() && !isTyping
                    ? 'linear-gradient(135deg, #1a4480, #0ea5e9)'
                    : '#e5e7eb',
                  border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: inputValue.trim() && !isTyping ? 'pointer' : 'not-allowed',
                  color: inputValue.trim() && !isTyping ? '#fff' : '#9ca3af',
                  transition: 'all 0.2s'
                }}
              >
                <SendIcon />
              </button>
            </div>
            <div style={{ textAlign: 'center', marginTop: '6px', fontSize: '10.5px', color: '#d1d5db' }}>
              {micSupported
                ? 'Press Enter to send · 🎤 Click mic to speak · CeylonBank Virtual Assistant v1.0'
                : 'Press Enter to send · CeylonBank Virtual Assistant v1.0'}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
