// utils/emotion.js
// Emotional intelligence for the bot — context-aware emoji + tone selection.
//
// The doc (§4.7) requires emojis that reflect surprise, happiness, sadness
// "based on the situation". A blanket 🤖 on every reply is not enough.
//
// We make two passes:
//   1. Sentiment analysis on the USER's message (positive / negative /
//      urgent / confused / neutral) using a small lexicon.
//   2. Intent-type emoji baseline (greeting → 👋, complaint → 😟, etc.)
//
// The user's sentiment wins when it's strong (e.g. "this is fraud!"),
// otherwise we fall back to the intent baseline.

const { normalize } = require('./lemmatizer');

// Sentiment lexicons — tuned for banking conversations.
const POSITIVE_WORDS = [
  'thank', 'thanks', 'thx', 'thnks', 'great', 'awesome', 'amazing',
  'love', 'wonderful', 'excellent', 'perfect', 'good', 'nice', 'happy',
  'pleased', 'fantastic', 'brilliant', 'cool', 'helpful', 'glad'
];

const NEGATIVE_WORDS = [
  'angry', 'mad', 'furious', 'frustrated', 'frustrating', 'annoyed',
  'irritated', 'upset', 'disappointed', 'unhappy', 'sad', 'depressed',
  'terrible', 'awful', 'horrible', 'bad', 'worst', 'hate', 'fed up',
  'wrong', 'broken', 'failed', 'failure', 'error', 'issue',
  'problem', 'complaint', 'complain', 'stuck', 'crap', 'useless'
];

// Worry / anxiety — softer than anger, gets a reassuring (not apologetic) tone.
const WORRIED_WORDS = [
  'worried', 'worry', 'worrying', 'anxious', 'anxiety', 'nervous',
  'scared', 'afraid', 'fear', 'concerned', 'concern', 'panic',
  'panicking', 'stressed', 'tense', 'uneasy'
];

const URGENT_WORDS = [
  'urgent', 'urgently', 'emergency', 'asap', 'immediately', 'immediate',
  'quick', 'quickly', 'hurry', 'right now', 'right away'
];

// High-severity banking signals — these always trigger an alarmed/empathetic tone
// regardless of other lexicon hits.
const ALARM_WORDS = [
  'fraud', 'fraudulent', 'stolen', 'unauthorized', 'unauthorised',
  'hacked', 'phishing', 'scam', 'lost my card', 'lost card',
  'card stolen', 'compromised', 'suspicious'
];

const CONFUSED_WORDS = [
  'confused', 'dont understand', 'not sure', 'unclear', 'what do you mean',
  'no idea', 'lost'
];

// Intent → default emoji + tone. Used when user sentiment is neutral.
const INTENT_EMOJI = {
  greeting:           { emoji: '👋', tone: 'warm' },
  goodbye:            { emoji: '👋', tone: 'warm' },
  thanks:             { emoji: '😊', tone: 'happy' },
  identity:           { emoji: '🤖', tone: 'friendly' },
  balance_inquiry:    { emoji: '💰', tone: 'neutral' },
  transaction_history:{ emoji: '📋', tone: 'neutral' },
  transfer_money:     { emoji: '💸', tone: 'neutral' },
  card_support:       { emoji: '💳', tone: 'neutral' },
  loan_info:          { emoji: '🏠', tone: 'neutral' },
  fixed_deposit:      { emoji: '📈', tone: 'neutral' },
  account_opening:    { emoji: '🏦', tone: 'encouraging' },
  branch_location:    { emoji: '📍', tone: 'neutral' },
  banking_services:   { emoji: '🏦', tone: 'warm' },
  customer_support:   { emoji: '📞', tone: 'reassuring' },
  password_reset:     { emoji: '🔐', tone: 'reassuring' },
  faq:                { emoji: '❓', tone: 'neutral' },
  complaint:          { emoji: '😟', tone: 'empathetic' },
  unknown:            { emoji: '🤔', tone: 'curious' },
  teaching_prompt:    { emoji: '📚', tone: 'curious' },
  teaching_thanks:    { emoji: '🎉', tone: 'happy' },
  profile_remember:   { emoji: '😊', tone: 'warm' },
  profile_welcome_back:{ emoji: '👋', tone: 'warm' },
};

/**
 * Detect sentiment from user message. Returns one of:
 *   - 'alarmed'   (fraud / stolen / hacked — overrides everything)
 *   - 'urgent'    (asap / emergency / now)
 *   - 'worried'   (worried / anxious / scared / concerned)
 *   - 'negative'  (problem / angry / wrong / frustrated)
 *   - 'positive'  (thanks / great / happy)
 *   - 'confused'  (don't understand)
 *   - 'neutral'   (default)
 */
function detectSentiment(message) {
  if (!message) return 'neutral';
  const m = normalize(message);
  if (!m) return 'neutral';

  if (ALARM_WORDS.some(w => m.includes(w))) return 'alarmed';

  // Count hits in each lexicon
  const tokens = m.split(' ');
  const has = (list) => list.some(w => tokens.includes(w) || m.includes(w));

  if (has(URGENT_WORDS) && has(NEGATIVE_WORDS)) return 'alarmed';
  if (has(URGENT_WORDS)) return 'urgent';
  if (has(NEGATIVE_WORDS)) return 'negative';
  if (has(WORRIED_WORDS)) return 'worried';
  if (has(CONFUSED_WORDS)) return 'confused';
  if (has(POSITIVE_WORDS)) return 'positive';
  return 'neutral';
}

// Sentiment → emoji + tone override. These trump the intent default
// when the user expresses a strong feeling.
const SENTIMENT_EMOJI = {
  alarmed:  { emoji: '⚠️', tone: 'urgent-empathetic',
              prefix: "I understand this is urgent — let me help right away. " },
  urgent:   { emoji: '⚡', tone: 'urgent',
              prefix: "Got it — let's handle this quickly. " },
  negative: { emoji: '😟', tone: 'empathetic',
              prefix: "I'm sorry to hear that. " },
  worried:  { emoji: '🤝', tone: 'reassuring',
              prefix: "I understand your concern — let me help. " },
  confused: { emoji: '🤔', tone: 'patient',
              prefix: "No problem, let me clarify. " },
  positive: { emoji: '😊', tone: 'happy',
              prefix: "" },
  neutral:  { emoji: null, tone: 'neutral',
              prefix: "" },
};

/**
 * Select the appropriate emoji + tone given the intent and the user's
 * message. Returns:
 *   {
 *     emoji:     '⚠️',                    // single emoji, may be null
 *     tone:      'urgent-empathetic',
 *     sentiment: 'alarmed',
 *     prefix:    'I understand…'         // optional prefix to soften / acknowledge
 *   }
 */
function selectEmotion(intent, userMessage) {
  const sentiment = detectSentiment(userMessage);
  const intentDefault = INTENT_EMOJI[intent] || INTENT_EMOJI.unknown;

  // For strong sentiments, override intent default.
  if (sentiment === 'alarmed' || sentiment === 'negative'
      || sentiment === 'worried' || sentiment === 'confused') {
    const sentimentChoice = SENTIMENT_EMOJI[sentiment];
    return {
      emoji: sentimentChoice.emoji || intentDefault.emoji,
      tone: sentimentChoice.tone,
      sentiment,
      prefix: sentimentChoice.prefix,
    };
  }

  // Urgent + a non-trivial intent → blend
  if (sentiment === 'urgent') {
    return {
      emoji: '⚡',
      tone: 'urgent',
      sentiment,
      prefix: SENTIMENT_EMOJI.urgent.prefix,
    };
  }

  // Positive sentiment on a thanks-like intent → keep happy emoji
  if (sentiment === 'positive') {
    return {
      emoji: intent === 'thanks' || intent === 'compliment' ? '😊' : (intentDefault.emoji || '😊'),
      tone: 'happy',
      sentiment,
      prefix: '',
    };
  }

  // Neutral sentiment → use intent default
  return {
    emoji: intentDefault.emoji,
    tone: intentDefault.tone,
    sentiment: 'neutral',
    prefix: '',
  };
}

/**
 * Apply emotional context to a response message string. Prepends the
 * empathy prefix (if any) and ensures the message doesn't already
 * start with the same emoji.
 */
function applyEmotion(messageText, emotion) {
  if (!messageText || typeof messageText !== 'string') return messageText;
  let out = messageText;
  if (emotion.prefix && !out.toLowerCase().startsWith(emotion.prefix.toLowerCase().slice(0, 12))) {
    out = emotion.prefix + out;
  }
  return out;
}

module.exports = {
  detectSentiment,
  selectEmotion,
  applyEmotion,
  INTENT_EMOJI,
  SENTIMENT_EMOJI,
};
