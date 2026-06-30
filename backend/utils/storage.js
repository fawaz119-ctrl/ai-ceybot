// utils/storage.js
// Persistent JSON-file storage for self-learned answers and user profiles.
//
// Design:
//   - Two files under backend/data/: learned-answers.json, user-profiles.json
//   - Each store is read once on startup, mutated in memory, and written
//     atomically (write to .tmp, then rename) on every change.
//   - Atomic rename avoids half-written JSON if the process crashes mid-write.
//   - This is single-process safe. For multi-instance deployments, swap in
//     a real DB.

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const LEARNED_PATH = path.join(DATA_DIR, 'learned-answers.json');
const PROFILES_PATH = path.join(DATA_DIR, 'user-profiles.json');

// In-memory caches — sole source of truth at runtime.
let learnedCache = null;
let profilesCache = null;

/** Ensure the data dir + file exist; load JSON or default to {}. */
function loadFile(filePath, fallback = {}) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf8');
      return { ...fallback };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return { ...fallback };
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[storage] Failed to load ${filePath}:`, err.message);
    // Don't blow up — return fallback so the bot keeps working.
    return { ...fallback };
  }
}

/** Atomic write — write to .tmp, then rename. */
function saveFile(filePath, data) {
  try {
    const tmp = filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
    return true;
  } catch (err) {
    console.error(`[storage] Failed to save ${filePath}:`, err.message);
    return false;
  }
}

// ── Learned answers (self-learning / bot training) ──────────────────

/**
 * Shape: { [normalizedQuestion: string]: { answer: string, taughtBy: sessionId, taughtAt: ISOString, hits: number } }
 * Keying on the normalized form so "What is the SWIFT code?" and
 * "what is the swift code" hit the same entry.
 */
function getLearned() {
  if (learnedCache === null) learnedCache = loadFile(LEARNED_PATH, {});
  return learnedCache;
}

function rememberAnswer(normalizedQuestion, answer, sessionId) {
  const store = getLearned();
  store[normalizedQuestion] = {
    answer: answer.trim(),
    taughtBy: sessionId || 'anonymous',
    taughtAt: new Date().toISOString(),
    hits: 0,
  };
  saveFile(LEARNED_PATH, store);
  return store[normalizedQuestion];
}

function recallAnswer(normalizedQuestion) {
  const store = getLearned();
  const entry = store[normalizedQuestion];
  if (!entry) return null;
  // Track usage so we can show "this was learned from a user" / popularity.
  entry.hits = (entry.hits || 0) + 1;
  saveFile(LEARNED_PATH, store);
  return entry;
}

function listLearned() {
  return Object.entries(getLearned()).map(([q, v]) => ({ question: q, ...v }));
}

// ── User profiles ──────────────────────────────────────────────────

/**
 * Shape: { [sessionId]: { name, firstSeen, lastSeen, interactionCount, interests: [] } }
 * sessionId is the keying ID — frontend persists it across browser refreshes
 * via localStorage.
 */
function getProfiles() {
  if (profilesCache === null) profilesCache = loadFile(PROFILES_PATH, {});
  return profilesCache;
}

function getProfile(sessionId) {
  if (!sessionId) return null;
  return getProfiles()[sessionId] || null;
}

function upsertProfile(sessionId, updates = {}) {
  if (!sessionId) return null;
  const profiles = getProfiles();
  const now = new Date().toISOString();
  const existing = profiles[sessionId];

  if (existing) {
    profiles[sessionId] = {
      ...existing,
      ...updates,
      lastSeen: now,
      interactionCount: (existing.interactionCount || 0) + 1,
    };
  } else {
    profiles[sessionId] = {
      sessionId,
      name: updates.name || null,
      firstSeen: now,
      lastSeen: now,
      interactionCount: 1,
      interests: updates.interests || [],
      ...updates,
    };
  }
  saveFile(PROFILES_PATH, profiles);
  return profiles[sessionId];
}

/**
 * Update profile fields WITHOUT bumping interactionCount. Use this when
 * the bump has already been done for the current request (e.g. by an
 * earlier touchProfile call), to avoid double-counting.
 */
function setProfileFields(sessionId, fields = {}) {
  if (!sessionId) return null;
  const profiles = getProfiles();
  const now = new Date().toISOString();
  const existing = profiles[sessionId];

  if (existing) {
    profiles[sessionId] = { ...existing, ...fields, lastSeen: now };
  } else {
    profiles[sessionId] = {
      sessionId,
      name: fields.name || null,
      firstSeen: now,
      lastSeen: now,
      interactionCount: 1,   // first message; matches what touchProfile would do
      interests: fields.interests || [],
      ...fields,
    };
  }
  saveFile(PROFILES_PATH, profiles);
  return profiles[sessionId];
}

function addInterest(sessionId, interest) {
  if (!sessionId || !interest) return null;
  const profiles = getProfiles();
  const p = profiles[sessionId];
  if (!p) return null;
  if (!Array.isArray(p.interests)) p.interests = [];
  if (!p.interests.includes(interest)) {
    p.interests.push(interest);
    saveFile(PROFILES_PATH, profiles);
  }
  return p;
}

// ── Test / dev utilities ───────────────────────────────────────────

function _resetForTests() {
  learnedCache = {};
  profilesCache = {};
  saveFile(LEARNED_PATH, {});
  saveFile(PROFILES_PATH, {});
}

module.exports = {
  // learned answers
  getLearned,
  rememberAnswer,
  recallAnswer,
  listLearned,
  // profiles
  getProfile,
  getProfiles,
  upsertProfile,
  setProfileFields,
  addInterest,
  // testing
  _resetForTests,
  // paths (exposed for the test runner)
  LEARNED_PATH,
  PROFILES_PATH,
};
