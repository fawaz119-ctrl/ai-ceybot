// utils/lemmatizer.js
// Lightweight lemmatizer for keyword-based intent matching.
//
// The doc (section 3.3) specifies that "What courses do you offer?" and
// "What are the courses available?" must resolve to the same intent.
// We do this without heavy NLP libraries — just normalization + a small
// stemmer + stopword removal + chat-abbreviation expansion.
//
// Good enough for a rule-based bot. If the project ever grows, swap in
// `natural` or `compromise` here without changing the public API.

// English stopwords — words that carry no intent signal on their own.
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'doing',
  'will', 'would', 'could', 'should', 'shall', 'can', 'may', 'might', 'must',
  'i', 'me', 'my', 'mine', 'we', 'us', 'our', 'ours',
  'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers',
  'it', 'its', 'they', 'them', 'their', 'theirs',
  'this', 'that', 'these', 'those',
  'what', 'which', 'who', 'whom', 'whose', 'when', 'where', 'why', 'how',
  'to', 'of', 'in', 'on', 'at', 'by', 'for', 'with', 'about',
  'from', 'as', 'into', 'through', 'during', 'before', 'after',
  'pls', 'please', 'tell', 'show', 'give', 'want', 'need',
  'there', 'here', 'so', 'just', 'only', 'also', 'too', 'very',
  'some', 'any', 'all', 'each', 'every', 'no', 'not', 'nor',
  'than', 'because', 'up', 'down', 'out', 'off', 'over', 'under'
]);

// Chat-speak / abbreviation expansion — applied during normalization so
// "how r u" becomes "how are you" before lemmatizing. This bridges the
// casual-typing gap that defeats naive keyword matching.
const ABBREVIATIONS = {
  'r': 'are', 'u': 'you', 'ur': 'your', 'urs': 'yours',
  'plz': 'please', 'pls': 'please',
  'thx': 'thanks', 'thnks': 'thanks', 'thnx': 'thanks', 'ty': 'thanks',
  'msg': 'message', 'msgs': 'messages',
  'gud': 'good', 'gd': 'good', 'gr8': 'great',
  'wat': 'what', 'wht': 'what',
  'hw': 'how', 'y': 'why',
  'asap': 'soon', 'btw': 'by the way',
  'b4': 'before',
  'acc': 'account', 'accnt': 'account',
  'bal': 'balance', 'amt': 'amount',
  'txn': 'transaction', 'txns': 'transactions',
  'ib': 'internet banking', 'mb': 'mobile banking',
};

// Irregular forms — can't be handled by suffix rules.
const IRREGULARS = {
  'children': 'child', 'people': 'person', 'men': 'man', 'women': 'woman',
  'feet': 'foot', 'teeth': 'tooth', 'mice': 'mouse',
  'better': 'good', 'best': 'good', 'worse': 'bad', 'worst': 'bad',
  'went': 'go', 'gone': 'go', 'going': 'go',
  'made': 'make', 'making': 'make',
  'said': 'say', 'saying': 'say',
  'took': 'take', 'taken': 'take', 'taking': 'take',
  'gave': 'give', 'given': 'give', 'giving': 'give',
  'got': 'get', 'gotten': 'get', 'getting': 'get',
  'sent': 'send', 'sending': 'send',
  'paid': 'pay', 'paying': 'pay',
  'bought': 'buy', 'buying': 'buy',
  'lost': 'lose', 'losing': 'lose',
  // banking-specific verbs
  'transferred': 'transfer', 'transferring': 'transfer',
  'deposited': 'deposit', 'depositing': 'deposit',
  'withdrew': 'withdraw', 'withdrawn': 'withdraw', 'withdrawing': 'withdraw',
  'opened': 'open', 'opening': 'open',
  'closed': 'close', 'closing': 'close',
  'blocked': 'block', 'blocking': 'block',
};

// Banking-domain synonym map — collapses near-equivalent terms onto a
// canonical lemma. Bridges "loan" / "loans" / "lending" / "borrow"
// without listing all four in every pattern array.
const SYNONYMS = {
  'loans': 'loan', 'lending': 'loan', 'borrow': 'loan', 'borrowing': 'loan',
  'fd': 'deposit', 'deposits': 'deposit', 'fds': 'deposit',
  'cards': 'card', 'atms': 'atm',
  'branches': 'branch', 'office': 'branch', 'offices': 'branch',
  'transactions': 'transaction', 'statements': 'statement',
  'balances': 'balance', 'accounts': 'account',
  'rates': 'rate', 'interest': 'rate',
  'pwd': 'password', 'passwords': 'password', 'pins': 'pin',
};

/**
 * Stem a single word using lightweight suffix rules.
 * Order matters — most specific rules first.
 */
function stem(word) {
  if (!word || word.length < 3) return word;
  if (IRREGULARS[word]) return IRREGULARS[word];
  if (SYNONYMS[word]) return SYNONYMS[word];

  // -ies → -y (cities → city, policies → policy)
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('ied')) return word.slice(0, -3) + 'y';

  // -ing (running → run, checking → check)
  if (word.length > 5 && word.endsWith('ing')) {
    let s = word.slice(0, -3);
    if (s.length > 2 && s[s.length - 1] === s[s.length - 2]) s = s.slice(0, -1);
    return s;
  }

  // -ed (opened → open, blocked → block)
  if (word.length > 4 && word.endsWith('ed')) {
    let s = word.slice(0, -2);
    if (s.length > 2 && s[s.length - 1] === s[s.length - 2]) s = s.slice(0, -1);
    return s;
  }

  // -es plurals: only strip "es" when the stem ends in a TRUE sibilant
  // cluster (x/z/ch/sh) — NOT when it just happens to end in 's'. This
  // prevents "courses" → "cours" while still handling "boxes" → "box".
  if (word.length > 3 && word.endsWith('es')) {
    const stripped = word.slice(0, -2);
    if (/(x|z|ch|sh)$/.test(stripped)) return stripped;
    // else fall through to plain -s rule
  }

  // Plain plural: strip trailing 's' (loans → loan, cards → card, courses → course)
  if (word.length > 3 && word.endsWith('s') &&
      !word.endsWith('ss') && !word.endsWith('us') && !word.endsWith('is')) {
    return word.slice(0, -1);
  }

  return word;
}

/**
 * Normalize raw user input: lowercase, expand abbreviations, strip
 * punctuation, collapse whitespace.
 */
function normalize(text) {
  if (!text || typeof text !== 'string') return '';
  let s = text.toLowerCase()
    .replace(/[^\w\s']/g, ' ')   // keep apostrophes for "can't"
    .replace(/\s+/g, ' ')
    .trim();

  // Expand chat abbreviations token-by-token
  s = s.split(' ').map(t => ABBREVIATIONS[t] || t).join(' ');
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Full lemmatize: returns the normalized string plus the meaningful
 * lemma set used for intent matching.
 *
 *   lemmatize("What are the courses available?")
 *   → meaningful: ["course", "available"]
 *
 *   lemmatize("courses?")
 *   → meaningful: ["course"]
 *
 * Both share "course" — the intent matcher routes them identically.
 */
function lemmatize(text) {
  const normalized = normalize(text);
  if (!normalized) {
    return { normalized: '', tokens: [], lemmas: [], meaningful: [] };
  }
  const tokens = normalized.split(' ').filter(Boolean);
  const lemmas = tokens.map(stem);
  const meaningful = lemmas.filter(t => !STOPWORDS.has(t) && t.length > 1);
  return { normalized, tokens, lemmas, meaningful };
}

/**
 * Match a message against a keyword/phrase pattern.
 *
 * Strategy:
 *   - If the pattern has CONTENT words (e.g. "balance", "block card"),
 *     match by meaningful-lemma overlap. All pattern lemmas must be
 *     present in the message lemmas, order-independent.
 *   - If the pattern is stopword-heavy (e.g. "how are you", "good morning",
 *     "what is your name") it has no meaningful lemmas — fall back to
 *     normalized substring match. Abbreviation expansion in normalize()
 *     handles "how r u" → "how are you".
 */
function lemmaMatches(message, pattern) {
  if (!message || !pattern) return false;
  const msgL = lemmatize(message);
  const patL = lemmatize(pattern);

  if (!patL.normalized) return false;

  if (patL.meaningful.length > 0) {
    return patL.meaningful.every(p => msgL.meaningful.includes(p));
  }
  return msgL.normalized.includes(patL.normalized);
}

module.exports = {
  normalize,
  stem,
  lemmatize,
  lemmaMatches,
  STOPWORDS,
  ABBREVIATIONS,
  IRREGULARS,
  SYNONYMS,
};
