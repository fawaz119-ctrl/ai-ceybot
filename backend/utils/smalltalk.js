// utils/smalltalk.js
// Smalltalk handler with randomized responses.
//
// Implements two doc requirements at once:
//   - §4.3 Smalltalk: hash-map style key-value mapping for casual conversation
//   - §3.4 Randomness: same question → varied answers, picked at random
//
// Each smalltalk category has a `patterns` array (matched via lemmatizer)
// and a `responses` array (one is picked uniformly at random per request).
// This mirrors the Java reference implementation in the doc's appendix.

const { lemmaMatches, normalize } = require('./lemmatizer');

// Smalltalk categories. Order matters — more specific patterns
// (e.g., "what is your name") must come before broader ones
// (e.g., "name").
const SMALLTALK = [
  {
    id: 'identity',
    patterns: ['what is your name', 'whats your name', 'your name', 'who are you', 'name pls'],
    responses: [
      "I'm your **CeylonBank Virtual Assistant** 🏦 — you can call me CeyBot.",
      "I'm **CeyBot**, the CeylonBank Virtual Assistant. Here to help with all your banking needs!",
      "The name's **CeyBot** 🤖 — your friendly CeylonBank assistant.",
      "I'm CeyBot — CeylonBank's virtual assistant. How can I help you today?",
    ],
  },
  {
    id: 'how_are_you',
    patterns: ['how are you', 'how r u', 'how do you do', 'how is it going', 'hows it going', 'you doing', 'how r u doing'],
    responses: [
      "I'm doing great, thanks for asking! 😊 How about you?",
      "I'm fine — and ready to help with your banking. What can I do for you?",
      "I'm good, dear! 😊 What banking service can I assist with today?",
      "Hey, nice to see you! 👋 All systems running smoothly here.",
      "Not bad at all, thanks! 🤖 How can I assist?",
      "Alright! 😄 Let me know how I can help.",
    ],
  },
  {
    id: 'greeting_morning',
    patterns: ['good morning', 'gud morning', 'morning'],
    responses: [
      "Good morning! ☀️ How can I help with your banking today?",
      "Good morning to you! ☕ Ready to assist with anything banking-related.",
      "Morning! 🌅 Hope you're having a great start to your day. How can I help?",
      "Good morning! 👋 What banking service can I assist you with?",
    ],
  },
  {
    id: 'greeting_afternoon',
    patterns: ['good afternoon', 'afternoon'],
    responses: [
      "Good afternoon! 🌞 How can I help you today?",
      "Good afternoon! Ready to assist with your banking needs.",
      "Hello — good afternoon! 👋 What can I do for you?",
    ],
  },
  {
    id: 'greeting_evening',
    patterns: ['good evening', 'evening'],
    responses: [
      "Good evening! 🌆 How can I help with your banking today?",
      "Good evening to you! 👋 What banking service can I assist with?",
      "Evening! 🌙 Let me know how I can help.",
    ],
  },
  {
    id: 'greeting_night',
    patterns: ['good night', 'goodnight', 'gn'],
    responses: [
      "Good night! 🌙 Thanks for banking with us — have a peaceful evening.",
      "Good night! 😴 I'll be here 24/7 if you need anything.",
      "Sleep well! 🌙 CeylonBank's always here for you.",
    ],
  },
  {
    id: 'greeting_general',
    // Catch-all greetings — must come AFTER the time-of-day variants above.
    patterns: ['hello', 'hi', 'hey', 'hiya', 'hola', 'greetings', 'howdy', 'sup'],
    responses: [
      "Hi! 👋 Welcome to CeylonBank. How can I help?",
      "Hello! 🏦 What banking service can I assist you with today?",
      "Hello dear! 😊 Ready to help with your banking needs.",
      "Hey, nice to see you! 👋 What can I do for you?",
      "Hi there! 🤖 I'm here to help with anything banking-related.",
    ],
  },
  {
    id: 'thanks',
    patterns: ['thank you', 'thanks', 'thx', 'thnks', 'ty', 'much appreciated', 'appreciate it'],
    responses: [
      "You're very welcome! 😊 Anything else I can help with?",
      "Happy to help! 🤖 Let me know if you need anything else.",
      "My pleasure, dear! 💙 Is there anything else?",
      "Glad I could help! 😄 Stay safe.",
      "You're welcome! 🏦 CeylonBank is always here for you.",
    ],
  },
  {
    id: 'goodbye',
    patterns: ['bye', 'goodbye', 'see you', 'see ya', 'cya', 'take care', 'farewell', 'gotta go', 'i have to go'],
    responses: [
      "Goodbye! 👋 Thanks for banking with CeylonBank. Have a great day!",
      "See you soon! 😊 Stay safe and bank smart.",
      "Take care! 💙 Reach out anytime — I'm here 24/7.",
      "Bye for now! 🏦 Have a wonderful day ahead.",
      "Goodbye dear! Thanks for chatting. Come back anytime!",
    ],
  },
  {
    id: 'help_me',
    patterns: ['help me', 'i need help', 'can you help', 'help'],
    responses: [
      "Of course! 😊 I can help with balance checks, transfers, loans, FD rates, card issues, and more. What do you need?",
      "Sure thing! 🤝 Just tell me what banking service you need help with.",
      "Absolutely — I'm here to help! What's on your mind?",
      "Happy to help! 🤖 What can I assist with today?",
    ],
  },
  {
    id: 'what_can_you_do',
    patterns: ['what can you do', 'what do you do', 'your features', 'your capabilities', 'help me with what'],
    responses: [
      "I can help you with: 💰 balance checks, 📋 transactions, 💸 transfers, 💳 card support, 🏠 loans, 📈 fixed deposits, 🏦 account opening, 📍 branch locations, 🔐 password resets and 24/7 banking FAQs.",
      "Lots of things! 🤖 Account info, transfers, loan details, FD rates, card support, and more. What do you need?",
    ],
  },
  {
    id: 'how_old',
    patterns: ['how old are you', 'your age', 'how old r u'],
    responses: [
      "I'm an AI — I don't really age! 🤖 But I'm always learning new things to serve you better.",
      "Old enough to know my way around banking, young enough to be tireless! 😄",
      "Ageless 🤖 — but always up to date on banking info!",
    ],
  },
  {
    id: 'are_you_real',
    patterns: ['are you a bot', 'are you real', 'are you human', 'are you ai', 'real person'],
    responses: [
      "I'm a virtual assistant 🤖 — an AI built to help with your banking. For complex issues, you can always speak to a human at **1900**.",
      "Yes, I'm a bot! 🤖 I handle most banking queries instantly. For sensitive matters, our human team is at **1900** (24/7).",
      "I'm an AI assistant — not human, but always here to help! Need a real person? Call **1900**.",
    ],
  },
  {
    id: 'compliment',
    patterns: ['you are smart', 'you are clever', 'you are good', 'you are nice', 'good bot', 'nice bot', 'youre awesome'],
    responses: [
      "Aww, thanks! 😊 That makes my day.",
      "You're too kind! 💙 Glad I could help.",
      "Thank you! 🤖 Always doing my best for you.",
      "🥰 Compliments noted! How else can I help?",
    ],
  },
  {
    id: 'sorry_user',
    patterns: ['i am sorry', 'sorry', 'my bad', 'apologies'],
    responses: [
      "No worries at all! 😊 What can I help with?",
      "All good! 🤝 Let me know what you need.",
      "No need to apologize, dear! How can I assist?",
    ],
  },
  {
    id: 'feeling_bad',
    patterns: ['i am sad', 'i am tired', 'feeling bad', 'feeling down', 'not feeling good', 'i am stressed'],
    responses: [
      "I'm sorry to hear that 💙. I hope your day improves. If there's anything banking-related I can help with, I'm here.",
      "Sorry you're feeling that way 🤗. Take care of yourself. I'm here whenever you need.",
      "Hope you feel better soon ❤️. Let me know if I can ease anything banking-wise for you today.",
    ],
  },
];

/**
 * Pick a uniformly random element from an array.
 * Mirrors the Java reference: `int n = r1.nextInt(A.length);`
 */
function pickRandom(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const n = Math.floor(Math.random() * arr.length);
  return arr[n];
}

/**
 * Try to match the message against a smalltalk category.
 * Returns { id, message } if matched, otherwise null.
 *
 * Categories are tried in declaration order — more specific patterns first.
 */
function matchSmalltalk(message) {
  if (!message) return null;

  for (const category of SMALLTALK) {
    for (const pattern of category.patterns) {
      if (lemmaMatches(message, pattern)) {
        return {
          id: category.id,
          message: pickRandom(category.responses),
          random: true,
        };
      }
    }
  }
  return null;
}

module.exports = {
  SMALLTALK,
  matchSmalltalk,
  pickRandom,
};
