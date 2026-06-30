// backend/tests/run-tests.js
//
// Automated test runner for the 6 doc test cases (Table 4-1 in CHAT_BOT_TEC_DOC),
// adapted from the doc's education examples to this project's banking domain.
//
// Run with:  node backend/tests/run-tests.js
//
// Doc test → banking adaptation:
//   1. "Good Morning"             → smalltalk greeting_morning response
//   2. "What is your name"        → identity response containing "CeyBot"
//   3. "How are you" (1st)        → one of how_are_you responses
//   4. "How are you" (repeat)     → confirms RANDOMNESS (varied across calls)
//   5. "What loan products …"     → loan_info intent, ≥3 loan products
//   6. "What loans"               → same loan_info intent (LEMMATIZING test)

const express = require('express');
const http = require('http');
const path = require('path');

// Re-route data files to a tmp dir so tests don't pollute the real ones
const tmpDir = path.join(__dirname, '_tmp_data');
require('fs').mkdirSync(tmpDir, { recursive: true });
process.env.NODE_ENV = 'test';

// ── Test harness ────────────────────────────────────────────────────

const PORT = 5099;

function send(message, sessionId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ message, sessionId });
    const req = http.request({
      host: 'localhost', port: PORT, path: '/api/chat', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': data.length },
    }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

let pass = 0;
let fail = 0;
const failures = [];

function assert(condition, label, detail) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    pass++;
  } else {
    console.log(`  ✗ ${label}` + (detail ? `\n      ${detail}` : ''));
    fail++;
    failures.push({ label, detail });
  }
}

// ── Test cases ──────────────────────────────────────────────────────

async function runTests() {
  // Reset state
  require('../utils/storage')._resetForTests();

  const sid = 'sess_test_' + Date.now();

  console.log('\n🧪 Running doc test cases (banking-adapted)\n');
  console.log('═══════════════════════════════════════════\n');

  // ── Test 1: Good Morning → time-of-day greeting ─────────────────
  console.log('Test 1: "Good Morning" → greeting_morning response');
  {
    const r = await send('Good Morning', sid);
    assert(r.type === 'smalltalk', 'response type is smalltalk');
    assert(typeof r.message === 'string' && /morning/i.test(r.message),
           'response mentions morning', `got: ${r.message}`);
    assert(r.smalltalkId === 'greeting_morning',
           'smalltalkId is greeting_morning', `got: ${r.smalltalkId}`);
  }

  // ── Test 2: What is your name → bot identity ───────────────────
  console.log('\nTest 2: "What is your name" → bot identity');
  {
    const r = await send('What is your name', sid);
    assert(r.type === 'smalltalk', 'response type is smalltalk');
    assert(/cey ?bot|virtual assistant/i.test(r.message),
           'response identifies the bot', `got: ${r.message}`);
    assert(r.smalltalkId === 'identity',
           'smalltalkId is identity', `got: ${r.smalltalkId}`);
  }

  // ── Test 3 & 4: Randomness — same Q must produce ≥2 distinct A ─
  console.log('\nTest 3 + 4: "How are you" — randomness (≥2 distinct answers in 8 calls)');
  {
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const r = await send('How are you', sid);
      seen.add(r.message);
      if (i < 2) {
        assert(r.smalltalkId === 'how_are_you',
               `call ${i + 1}: smalltalkId is how_are_you`,
               `got: ${r.smalltalkId}`);
      }
    }
    assert(seen.size >= 2,
           `produced ${seen.size} distinct answers across 8 calls (expect ≥2)`,
           `answers: ${[...seen].map(s => s.slice(0, 30)).join(' | ')}`);
  }

  // ── Test 5: What loan products → banking loan_info intent ──────
  console.log('\nTest 5: "What loan products do you have" → loan_info');
  {
    const r = await send('What loan products do you have', sid);
    assert(r.intent === 'loan_info',
           'intent is loan_info', `got: ${r.intent}`);
    assert(Array.isArray(r.loans) && r.loans.length >= 3,
           `returns ≥3 loan products (got ${r.loans?.length || 0})`);
    const types = (r.loans || []).map(l => l.type || l.name || '').join(' ').toLowerCase();
    assert(/personal/.test(types) && /home/.test(types) && /vehicle/.test(types),
           'loans include Personal, Home, and Vehicle',
           `types: ${types}`);
  }

  // ── Test 6: What loans → same intent (LEMMATIZER) ──────────────
  console.log('\nTest 6: "What loans" → SAME loan_info intent (lemmatizer test)');
  {
    const r = await send('What loans', sid);
    assert(r.intent === 'loan_info',
           'intent is still loan_info despite shorter query',
           `got: ${r.intent}`);
    assert(Array.isArray(r.loans) && r.loans.length >= 3,
           'returns the same loan products');
  }

  // ── Bonus: New banking_services intent ─────────────────────────
  console.log('\nBonus: "What services do you provide?" → banking_services');
  {
    const r = await send('What services do you provide?', 'sess_services');
    assert(r.intent === 'banking_services',
           'intent is banking_services (was previously "unknown")',
           `got: ${r.intent}`);
    assert(/service/i.test(r.message || ''),
           'response lists the available services',
           `got: ${(r.message || '').slice(0, 60)}`);
  }

  // ── Bonus: Professional fallback (teaching flow removed) ────────
  console.log('\nBonus: Unknown question → professional fallback (NOT a teach-me prompt)');
  {
    const r = await send('What is the airspeed of a swallow', 'sess_fallback');
    assert(r.type === 'fallback',
           'unknown question returns a professional fallback',
           `got type: ${r.type}`);
    assert(r.type !== 'teaching_prompt' && !/teach me|tell me the answer/i.test(r.message || ''),
           'bot does NOT ask the user to train it',
           `got: ${r.message}`);
    assert(/sorry|don't have information|do not have information/i.test(r.message || ''),
           'fallback uses a polite, professional tone',
           `got: ${(r.message || '').slice(0, 80)}`);
  }

  // ── Bonus: Emotion is NEVER treated as a name (the key bug fix) ──
  console.log('\nBonus: "I am frustrated…" is handled as emotion, NOT a name');
  {
    const sid = 'sess_emotion_name';
    const r1 = await send('I am frustrated because my card is blocked', sid);
    assert(r1.intent !== 'profile_remember' && !/nice to meet you|welcome aboard/i.test(r1.message || ''),
           '"frustrated" is NOT stored as the user name',
           `got intent: ${r1.intent}, msg: ${(r1.message || '').slice(0, 60)}`);
    assert(r1.intent === 'card_support',
           'routes to card_support (the actual banking need)',
           `got: ${r1.intent}`);
    assert(r1.sentiment === 'negative',
           'detects negative sentiment and adds an empathetic prefix',
           `got: ${r1.sentiment}`);

    // Follow-up greeting must NOT say "Welcome back, Frustrated!"
    const r2 = await send('hello', sid);
    assert(!/frustrated/i.test(r2.message || ''),
           'later greeting never says "Welcome back, Frustrated!"',
           `got: ${r2.message}`);
  }

  // ── Bonus: "I need help with my card" → card_support, not "help" ─
  console.log('\nBonus: "I need help with my card" → card_support (intent beats generic help)');
  {
    const r = await send('I need help with my card', 'sess_cardhelp');
    assert(r.intent === 'card_support',
           'concrete banking intent wins over generic smalltalk "help"',
           `got: ${r.intent}`);
  }

  // ── Bonus: Genuine name introduction still works ────────────────
  console.log('\nBonus: User profiling (genuine name remembered across messages)');
  {
    const newSid = 'sess_profile_test';
    const r1 = await send('My name is Ashan', newSid);
    assert(/ashan/i.test(r1.message || ''),
           'bot acknowledges a genuine name',
           `got: ${r1.message}`);

    const r2 = await send('hello again', newSid);
    assert(/ashan|welcome back/i.test(r2.message || ''),
           'returning-user greeting includes name or welcome-back',
           `got: ${r2.message}`);
  }

  // ── Bonus: Emotional intelligence ──────────────────────────────
  console.log('\nBonus: Emotional intelligence (sentiment-aware emojis)');
  {
    const r1 = await send('my card is stolen!!!', 'sess_emotion');
    assert(r1.sentiment === 'alarmed',
           'detects "alarmed" sentiment for stolen card',
           `got: ${r1.sentiment}`);
    assert(r1.emotion?.emoji === '⚠️' || /urgent/i.test(r1.message || ''),
           'response uses urgent emoji or tone',
           `emoji: ${r1.emotion?.emoji}, msg: ${r1.message?.slice(0, 80)}`);

    const r2 = await send('thanks so much for the help', 'sess_emotion');
    assert(r2.sentiment === 'positive',
           'detects "positive" sentiment for thanks',
           `got: ${r2.sentiment}`);

    const r3 = await send('I am worried about my loan application', 'sess_emotion2');
    assert(r3.sentiment === 'worried',
           'detects "worried" sentiment',
           `got: ${r3.sentiment}`);
  }

  // ── Summary ─────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════');
  console.log(`\n📊 Results: ${pass} passed, ${fail} failed (${pass + fail} total)\n`);
  if (fail > 0) {
    console.log('❌ FAILED tests:');
    failures.forEach(f => console.log(`   - ${f.label}${f.detail ? ': ' + f.detail : ''}`));
    process.exitCode = 1;
  } else {
    console.log('✅ All tests passed!');
  }
}

// ── Boot the test server ────────────────────────────────────────────

const app = express();
app.use(express.json());
app.use('/api/chat', require('../routes/chat'));

const server = app.listen(PORT, async () => {
  try {
    await runTests();
  } catch (err) {
    console.error('\n❌ Test runner crashed:', err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
