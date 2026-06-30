// routes/chat.js
// Main /api/chat endpoint orchestrator.
//
// Pipeline (priority order):
//   1. Name introduction  → remember the user's name (STRICTLY guarded so
//      emotional statements like "I am frustrated" are never taken as names)
//   2. Banking intent     → structured banking response (runs BEFORE smalltalk
//      so "I need help with my card" → card_support, not generic "help")
//   3. Smalltalk          → greetings, thanks, identity, goodbye (RANDOMIZED)
//   4. Professional fallback for anything unknown
//
// Cross-cutting:
//   - Emotional intelligence: sentiment-aware emoji + empathetic prefix
//   - User profile: name, interactionCount, interests → returning-user greeting
//
// NOTE: The old "self-learning / teach-me" flow has been intentionally
// REMOVED. The bot no longer asks users to train it during normal
// conversation; unknown questions get a professional fallback instead.

const express = require('express');
const router = express.Router();
const axios = require('axios');

const { detectIntent, generateResponse } = require('./banking-intents');
const { matchSmalltalk } = require('../utils/smalltalk');
const { selectEmotion, applyEmotion, detectSentiment } = require('../utils/emotion');
const {
  detectName, rememberName, noteInterest,
  returningUserGreeting, nameRememberedMessage, getName,
} = require('../utils/profile');
const { upsertProfile, getProfile } = require('../utils/storage');

// ── Helpers ─────────────────────────────────────────────────────────

function generateSessionId() {
  return 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Wrap a response object with emotion + intent metadata so the frontend
 * can render it consistently. The empathetic prefix is applied ONLY to the
 * `message` string (structured payloads like `loans`/`branches` are untouched).
 */
function decorate(response, intent, userMessage, sessionId) {
  const emotion = selectEmotion(intent, userMessage);

  const out = { ...response };
  if (typeof out.message === 'string' && emotion.prefix) {
    out.message = applyEmotion(out.message, emotion);
  }

  out.intent = intent;
  out.sentiment = emotion.sentiment;
  out.emotion = { emoji: emotion.emoji, tone: emotion.tone };
  out.sessionId = sessionId;
  out.timestamp = new Date().toISOString();

  return out;
}

/** Wrap a plain message string into the standard response shape. */
function plainMessage(text, type = 'message') {
  return { type, message: text };
}

// ── Main endpoint ───────────────────────────────────────────────────

router.post('/', async (req, res) => {
  try {
    const { message, sessionId: incomingSession, useAI } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const trimmed = message.trim();
    const sessionId = incomingSession || generateSessionId();

    // Bump interaction count ONCE for this request. Later profile writes use
    // setProfileFields() (via rememberName) so we don't double-count.
    upsertProfile(sessionId, {});

    // Detect intent + sentiment up front — both are needed by several steps.
    const intent = detectIntent(trimmed);
    const sentiment = detectSentiment(trimmed);

    // ── Optional AI-powered path (preserved; inert without an API key) ──
    if (useAI && (process.env.HUGGINGFACE_API_KEY || process.env.OPENAI_API_KEY)) {
      try {
        const aiResponse = await getAIResponse(trimmed);
        if (aiResponse) {
          return res.json({
            message: aiResponse, type: 'ai', sessionId,
            timestamp: new Date().toISOString(), source: 'ai',
          });
        }
      } catch (aiErr) {
        console.warn('AI call failed, falling back to rule-based:', aiErr.message);
      }
    }

    // ── 1. Name introduction (STRICTLY guarded) ───────────────────
    // Only treat the message as a name introduction when it is emotionally
    // neutral AND carries no banking intent. This is what prevents
    // "I am frustrated because my card is blocked" from being read as the
    // name "Frustrated". detectName() is itself hardened, but this guard is
    // a deliberate second layer of defense.
    if (sentiment === 'neutral' && intent === 'unknown') {
      const detectedName = detectName(trimmed);
      if (detectedName) {
        rememberName(sessionId, detectedName);
        return res.json(decorate(
          plainMessage(nameRememberedMessage(detectedName), 'profile_remember'),
          'profile_remember', trimmed, sessionId
        ));
      }
    }

    // ── 2. Banking intent (runs BEFORE smalltalk) ─────────────────
    // A concrete banking request always wins over casual chat, so
    // "I need help with my card" routes to card_support rather than the
    // generic "help" smalltalk reply.
    if (intent !== 'unknown') {
      const response = generateResponse(intent, trimmed);
      noteInterest(sessionId, intent);   // for returning-user personalization
      return res.json(decorate(response, intent, trimmed, sessionId));
    }

    // ── 3. Smalltalk (greetings, thanks, identity, goodbye…) ──────
    const smalltalk = matchSmalltalk(trimmed);
    if (smalltalk) {
      let messageText = smalltalk.message;

      // Returning-user greeting override (e.g. "Welcome back, Alice!")
      const isGreeting = smalltalk.id.startsWith('greeting_');
      if (isGreeting) {
        const returning = returningUserGreeting(sessionId);
        if (returning) messageText = returning;
      }

      // Occasionally personalize thanks / compliments with the user's name
      const name = getName(sessionId);
      if (name && (smalltalk.id === 'thanks' || smalltalk.id === 'compliment')
          && Math.random() < 0.5) {
        messageText = messageText.replace(/!\s*/, `, ${name}! `);
      }

      // Map smalltalk id → emotion intent key for emoji/tone selection
      const emotionKey = smalltalk.id.startsWith('greeting_') ? 'greeting'
                       : smalltalk.id === 'how_are_you' ? 'identity'
                       : smalltalk.id;
      return res.json(decorate(
        { type: 'smalltalk', message: messageText, smalltalkId: smalltalk.id },
        emotionKey, trimmed, sessionId
      ));
    }

    // ── 4. Professional fallback ──────────────────────────────────
    // Unknown request → polite, professional message + service suggestions.
    // (No "teach me the answer" prompts — that behavior was removed.)
    return res.json(decorate(
      generateResponse('unknown', trimmed),
      'unknown', trimmed, sessionId
    ));

  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({
      error: 'Banking assistant temporarily unavailable. Please call 1900 for assistance.',
      type: 'error',
    });
  }
});

// ── Other endpoints (preserved) ────────────────────────────────────

router.get('/suggestions', (req, res) => {
  res.json({
    welcome: "Hello! I'm CeyBot, your CeylonBank Virtual Assistant 🏦",
    subtitle: "How can I assist you today?",
    suggestions: [
      { label: "💰 Account Balance", value: "Check my account balance" },
      { label: "📋 Transactions", value: "Show recent transactions" },
      { label: "💸 Transfer Money", value: "How do I transfer money?" },
      { label: "💳 Card Support", value: "I need help with my card" },
      { label: "🏠 Loans", value: "Tell me about loan options" },
      { label: "📈 Fixed Deposits", value: "What are your FD rates?" },
      { label: "🏦 Open Account", value: "How do I open a new account?" },
      { label: "📍 Branch Locator", value: "Find nearest branch" },
      { label: "🔐 Password Reset", value: "I forgot my internet banking password" },
      { label: "❓ FAQs", value: "Show banking FAQs" },
    ],
  });
});

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'CeylonBank Chatbot API',
            timestamp: new Date().toISOString() });
});

// Inspect a profile (for debugging / demo)
router.get('/profile/:sessionId', (req, res) => {
  const p = getProfile(req.params.sessionId);
  if (!p) return res.status(404).json({ error: 'No profile for this session' });
  res.json(p);
});

// ── AI fallback (preserved) ────────────────────────────────────────

async function getAIResponse(message) {
  const systemPrompt = `You are CeyBot, a helpful virtual banking assistant for CeylonBank, a Sri Lankan bank.
You assist customers with: account balance inquiries, transaction history, money transfers, card support, loans, fixed deposits, account opening, branch locations, password resets, and general banking FAQs.
You are friendly, professional, and concise. Always remind users to verify critical financial information through official channels.
Do NOT provide investment advice, stock recommendations, or financial market analysis.
Respond in a conversational but professional tone. Use LKR (Sri Lankan Rupees) as the currency.`;

  if (process.env.HUGGINGFACE_API_KEY) {
    const response = await axios.post(
      'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1',
      { inputs: `<s>[INST] ${systemPrompt}\n\nUser: ${message} [/INST]` },
      { headers: { Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}` }, timeout: 15000 }
    );
    return response.data[0]?.generated_text?.split('[/INST]').pop()?.trim() || null;
  }

  if (process.env.OPENAI_API_KEY) {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 400,
        temperature: 0.7,
      },
      { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, timeout: 15000 }
    );
    return response.data.choices[0]?.message?.content?.trim() || null;
  }
  return null;
}

module.exports = router;
