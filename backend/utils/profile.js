// utils/profile.js
// User profiling — detect & remember the user's name across sessions.
//
// Doc §3.6: "Hello Ben! We have met before right?" — the bot should
// recognize returning users by name.
//
// We detect names from natural phrases like "my name is John", "I'm Alice",
// "call me Sarah", "this is Tom" — being conservative to avoid false
// positives like "I'm fine" or "I'm tired".

const { upsertProfile, setProfileFields, getProfile, addInterest } = require('./storage');

// Words that look like names structurally but aren't. If a user says
// "I'm fine", "I am tired", "I am frustrated", we must NEVER remember
// "fine" / "tired" / "frustrated" as their name.
//
// This list is intentionally broad and covers the full emotion lexicon so
// emotional statements ("I'm frustrated because my card is blocked") are
// never mistaken for a name introduction. See also the sentiment guard in
// routes/chat.js, which skips name detection entirely on emotional input.
const NOT_A_NAME = new Set([
  // states / general feelings
  'fine', 'good', 'great', 'ok', 'okay', 'alright', 'well', 'bad',
  'tired', 'sleepy', 'sick', 'sorry', 'busy', 'free', 'hungry',
  'back', 'here', 'there', 'home', 'away', 'done', 'ready', 'glad',
  // negative emotions (the bug this fixes — e.g. "I am frustrated")
  'angry', 'mad', 'furious', 'annoyed', 'irritated', 'upset',
  'frustrated', 'frustrate', 'disappointed', 'unhappy', 'sad',
  'depressed', 'worried', 'anxious', 'nervous', 'scared', 'afraid',
  'stressed', 'confused', 'lost', 'fed', 'fedup', 'devastated',
  'concerned', 'troubled', 'distressed', 'hopeless', 'helpless',
  // positive emotions
  'happy', 'excited', 'pleased', 'delighted', 'thankful', 'grateful',
  'satisfied', 'relieved', 'calm', 'fantastic', 'amazing', 'wonderful',
  // common modifiers
  'just', 'really', 'very', 'so', 'too', 'still', 'also', 'quite',
  'feeling', 'feel', 'getting', 'so',
  // pronouns / determiners
  'a', 'an', 'the', 'me', 'you', 'him', 'her', 'us', 'them', 'not',
  // common verbs as continuation
  'going', 'coming', 'doing', 'looking', 'trying', 'thinking', 'wondering',
  'having', 'getting', 'asking', 'calling', 'waiting', 'wanting',
  // numbers
  'one', 'two', 'three', 'first',
  // banking terms a user might emit after "I'm here for…"
  'interested', 'banking', 'using', 'new', 'old',
]);

// Regex patterns for name extraction, split into two tiers:
//
//   EXPLICIT patterns ("my name is X", "call me X") are unambiguous —
//   nobody writes "my name is frustrated". These are accepted even in
//   longer sentences.
//
//   LOOSE patterns ("I'm X", "I am X", "this is X") are easily confused
//   with feelings ("I'm frustrated") or statements ("this is wrong"). For
//   these, we additionally require that the captured word is the END of the
//   thought — i.e. followed by end-of-string or punctuation, NOT another
//   clause like "...because my card is blocked".
//
// Capture group 1 = the candidate name. Hyphenated names ("Mary-Jane") allowed.
const EXPLICIT_NAME_PATTERNS = [
  /\bmy\s+name\s+is\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
  /\bmy\s+name['']?s\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
  /\bcall\s+me\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
  /\bname['']?s\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,   // "name's John"
];

const LOOSE_NAME_PATTERNS = [
  /\bi\s+am\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
  /\bi['']?m\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
  /\bthis\s+is\s+([A-Za-z][A-Za-z\-']{1,19})\b/i,
];

// After a loose match, the captured name must be followed by one of these
// (end of string, sentence punctuation, or a friendly closer) to count as a
// real introduction. "I'm Alice" ✓  "I'm Alice, nice to meet you" ✓
// "I'm frustrated because…" ✗   "I am looking for a loan" ✗
function nameEndsThought(message, name) {
  // Find the name and inspect what immediately follows it.
  const re = new RegExp(name + "([\\s\\S]*)$", 'i');
  const m = message.match(re);
  if (!m) return false;
  const rest = (m[1] || '').trim().toLowerCase();
  if (rest === '') return true;                      // end of message
  if (/^[.!?,]/.test(rest)) {                        // immediate punctuation
    // allow "Alice, nice to meet you" but reject "Alice because ..."
    return !/^,?\s*(because|since|about|with|and|but|so|when|after|before)\b/.test(rest);
  }
  return false;                                      // another word follows → not a name
}

/**
 * Try to extract a name from the user's message.
 * Returns the cleaned name string, or null if none found / it's a NOT_A_NAME word.
 *
 * Examples:
 *   "Hi, my name is Ashan"                 → "Ashan"
 *   "I'm Alice"                            → "Alice"
 *   "I'm fine, thanks"                     → null  (NOT_A_NAME)
 *   "I am frustrated because my card…"     → null  (emotion + clause follows)
 *   "Call me Sarah please"                 → "Sarah"
 *   "I am tired today"                     → null
 */
function detectName(message) {
  if (!message || typeof message !== 'string') return null;

  const tryPattern = (pattern, requireEnd) => {
    const match = message.match(pattern);
    if (!match || !match[1]) return null;
    const candidate = match[1].toLowerCase();
    if (NOT_A_NAME.has(candidate)) return null;
    if (candidate.length < 2) return null;
    if (requireEnd && !nameEndsThought(message, match[1])) return null;
    // Title-case: "ashan" → "Ashan", "mary-jane" → "Mary-Jane".
    return candidate
      .split(/([-'])/)
      .map(part => part.length > 1 ? part[0].toUpperCase() + part.slice(1) : part)
      .join('');
  };

  // Explicit patterns first (unambiguous), then guarded loose patterns.
  for (const p of EXPLICIT_NAME_PATTERNS) {
    const name = tryPattern(p, false);
    if (name) return name;
  }
  for (const p of LOOSE_NAME_PATTERNS) {
    const name = tryPattern(p, true);
    if (name) return name;
  }
  return null;
}

/**
 * Remember the user's name. Stores in profile keyed by sessionId.
 * Returns the updated profile.
 */
function rememberName(sessionId, name) {
  if (!sessionId || !name) return null;
  return setProfileFields(sessionId, { name });
}

/**
 * Note an interest (an intent the user engaged with). Stored on the
 * profile so on return visits the bot can say "you were interested in
 * loans last time".
 */
function noteInterest(sessionId, intent) {
  if (!sessionId || !intent) return;
  // Skip trivial / no-signal intents
  const skip = ['greeting', 'goodbye', 'thanks', 'identity', 'unknown',
                'how_are_you', 'compliment', 'sorry_user'];
  if (skip.some(s => intent.startsWith(s))) return;
  // Profile is already ensured by the orchestrator's upsertProfile at the
  // start of the request; addInterest is a no-op if the profile is missing.
  addInterest(sessionId, intent);
}

/**
 * Build a returning-user greeting, if applicable.
 * Returns a string like "Welcome back, Alice! 👋" — or null if this is
 * a first-time / nameless user.
 */
function returningUserGreeting(sessionId) {
  const profile = getProfile(sessionId);
  if (!profile || !profile.name) return null;
  if (profile.interactionCount <= 1) return null;

  const name = profile.name;
  const interests = profile.interests || [];
  const interestMap = {
    loan_info: 'loans',
    fixed_deposit: 'fixed deposits',
    balance_inquiry: 'account balance',
    card_support: 'card services',
    transfer_money: 'money transfers',
    account_opening: 'opening an account',
    branch_location: 'branch locations',
  };

  // Pick the most-recent interest if any
  if (interests.length > 0) {
    const last = interests[interests.length - 1];
    const friendly = interestMap[last];
    if (friendly) {
      return `Welcome back, ${name}! 👋 Last time you were asking about ${friendly}. How can I help today?`;
    }
  }
  return `Welcome back, ${name}! 👋 Good to see you again. How can I help today?`;
}

/**
 * Build a "name remembered" confirmation message.
 */
function nameRememberedMessage(name) {
  // Small randomized array — keeps the bot feeling alive
  const variants = [
    `Nice to meet you, ${name}! 😊 I'll remember your name for next time.`,
    `Got it, ${name}! 👋 Pleasure to know you. How can I help?`,
    `Hello ${name}! 🤗 Lovely to meet you. What can I help with today?`,
    `Welcome aboard, ${name}! 🏦 I'll remember you. How can I assist?`,
  ];
  return variants[Math.floor(Math.random() * variants.length)];
}

/**
 * Get the user's name (or null). Used to occasionally personalize replies.
 */
function getName(sessionId) {
  const p = getProfile(sessionId);
  return p?.name || null;
}

module.exports = {
  detectName,
  rememberName,
  noteInterest,
  returningUserGreeting,
  nameRememberedMessage,
  getName,
  NOT_A_NAME,
};
