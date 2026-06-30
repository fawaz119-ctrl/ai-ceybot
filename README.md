# 🏦 CeylonBank Virtual Banking Assistant

A full-stack **Banking Chatbot System** built with Node.js/Express (backend) and React (frontend).  
Replaces all financial advisor/investment features with a complete banking assistant experience.

---

## 📁 Project Structure

```
ceylonbank-chatbot/
├── backend/
│   ├── data/
│   │   ├── mock-banking-data.js      # Mock customer/loan/branch data
│   │   ├── learned-answers.json      # (unused — self-learning disabled)
│   │   └── user-profiles.json        # ⭐ User profiles (persistent)
│   ├── utils/                        # ⭐ NLP modules (NEW)
│   │   ├── lemmatizer.js             #   Stemming + abbreviation expansion
│   │   ├── smalltalk.js              #   Casual conversation + randomness
│   │   ├── emotion.js                #   Sentiment-aware emoji selection
│   │   ├── storage.js                #   JSON-file persistence
│   │   └── profile.js                #   User name detection + profiling
│   ├── routes/
│   │   ├── chat.js                   # Main orchestrator (rewritten)
│   │   └── banking-intents.js        # Banking intent detection (lemmatizer-powered)
│   ├── tests/                        # ⭐ NEW
│   │   └── run-tests.js              #   6 doc test cases + bonuses
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/MessageRenderer.jsx
│   │   ├── utils/api.js
│   │   ├── App.js                    # sessionId now persists in localStorage
│   │   └── index.js
│   └── package.json
├── package.json
└── README.md
```

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# From root directory
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Backend Environment

```bash
cd backend
cp .env.example .env
# Edit .env — add AI API key if desired (optional)
```

### 3. Start Backend

```bash
cd backend
npm run dev        # Development (with nodemon)
# or
npm start          # Production
```
Backend runs on **http://localhost:5000**

### 4. Start Frontend

```bash
cd frontend
npm start
```
Frontend runs on **http://localhost:3000**

### 5. Run the Test Suite

```bash
cd backend
npm test
```
Runs the 6 doc-specified test cases (banking-adapted) plus bonus tests for the new banking-services intent, professional fallback, the emotion-vs-name fix, profiling, and emotional intelligence.

---

## 🧠 NLP Features (per CHAT_BOT_TEC_DOC requirements)

This bot implements all 7 NLP features described in the technical document:

### 1. Smalltalk (§4.3)
The bot handles casual conversation outside the banking domain — greetings, name questions, thanks, farewells, "how are you", "good morning/evening/night", compliments, and emotional check-ins. Implemented as a hash-map of pattern→response array in `backend/utils/smalltalk.js`.

### 2. Randomness (§3.4)
Same question → varied answer. Each smalltalk category has multiple response variants picked uniformly at random. Asking "How are you" 8 times produces 4-6 different replies (verified by the test suite).

### 3. Lemmatizing (§3.3)
The lemmatizer (`backend/utils/lemmatizer.js`) normalizes user input so that:
- `"What loans do you have?"`
- `"loans?"`
- `"tell me about borrowing"`
- `"loan options"`

…all resolve to the same `loan_info` intent. Handles plurals (`loans → loan`), verb forms (`borrowing → loan`), chat-speak (`r → are`, `u → you`, `thx → thanks`), abbreviations (`bal → balance`), stopword removal, and irregular forms.

### 4. Professional Fallback (no fake "learning")
The earlier build asked users to *teach* the bot answers during normal chat, then failed to recall them reliably. That behavior has been **removed**. When the bot encounters a question outside its banking knowledge it now responds professionally:

> *"I'm sorry, I currently don't have information about that specific banking request. I'm a banking assistant, so I can help you with the services below:"* — followed by service suggestions and the 24/7 hotline.

The bot never asks the user to train it mid-conversation, so demos stay predictable and professional.

### 5. Emotional Intelligence (§4.7)
Context-aware emoji + tone selection in `backend/utils/emotion.js`. The bot detects user sentiment and responds appropriately:

| User says… | Sentiment | Bot uses |
|---|---|---|
| "my card is stolen!!!" | alarmed | ⚠️ + *"I understand this is urgent…"* |
| "urgent — block my card" | urgent | ⚡ + *"Let's handle this quickly."* |
| "your app is broken" | negative | 😟 + *"I'm sorry to hear that."* |
| "I am frustrated, my card is blocked" | negative | 😟 + *"I'm sorry to hear that."* (routed to card support) |
| "I'm worried about my loan" | worried | 🤝 + *"I understand your concern — let me help."* |
| "I don't understand" | confused | 🤔 + *"Let me clarify."* |
| "thanks for the help" | positive | 😊 |
| "what's my balance" | neutral | 💰 (intent-default) |

### 6. User Profiling (§3.6)
The bot recognizes returning users and remembers their name:
- *"My name is Ashan"* → stored in profile
- Next message: *"hello"* → bot replies *"Welcome back, Ashan! 👋 Last time you were asking about loans. How can I help today?"*

Profiles persist to `backend/data/user-profiles.json` keyed by sessionId. The frontend persists `sessionId` in `localStorage` so users are recognized across browser refreshes. Tracks name, first/last seen timestamps, interaction count, and a list of interests (banking topics they've engaged with).

### 7. Test Suite
The 6 doc test cases (Table 4-1) are adapted to banking and runnable with `npm test`:

| # | Input | Expected | Tests |
|---|---|---|---|
| 1 | "Good Morning" | greeting_morning response | smalltalk match |
| 2 | "What is your name" | bot identity (CeyBot) | smalltalk match |
| 3 | "How are you" | one of how_are_you responses | smalltalk match |
| 4 | "How are you" (×8) | ≥2 distinct answers | **randomness** |
| 5 | "What loan products do you have" | loan_info intent w/ Personal/Home/Vehicle | banking intent |
| 6 | "What loans" | same loan_info intent | **lemmatizing** |

---

## 🤖 Chatbot Features

| Feature | Description |
|---|---|
| 💰 Account Balance | Shows demo account balance with card-style display |
| 📋 Transaction History | Lists recent transactions with debit/credit coloring |
| 💸 Money Transfer | Explains CEFTS, SLIPS, SWIFT transfer methods |
| 💳 Card Support | Card details, block/unblock, PIN change guidance |
| 🏠 Loan Information | Personal, Home, Vehicle, Education loan details |
| 📈 Fixed Deposits | FD rates table for all tenures |
| 🏦 Account Opening | Savings, Current, Minor account requirements |
| 📍 Branch Locator | All branches with address, hours, phone |
| 🔐 Password Reset | Step-by-step via app, web, ATM, or branch |
| ❓ Banking FAQs | Common banking questions answered |
| 🚨 Complaints | All escalation channels with response times |
| 🚨 Fraud Alert | Dedicated high-priority intent for fraud/stolen-card situations |
| 🏦 Banking Services | Overview of everything the assistant can help with |
| 📞 Customer Support | All contact channels (hotline, email, live chat, branch) |

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat` | Send a message, receive banking response |
| GET | `/api/chat/suggestions` | Initial quick-start suggestions |
| GET | `/api/chat/health` | Health check |
| GET | `/api/chat/profile/:sessionId` | Inspect a user profile (debug/demo) |

### POST `/api/chat` — Request Body
```json
{
  "message": "Check my account balance",
  "sessionId": "sess_optional_id",
  "useAI": false
}
```

### Response Example (Balance)
```json
{
  "type": "balance",
  "message": "Here is your account summary:",
  "data": { "accountHolder": "Ashan Fernando", "balance": "LKR 285,450.75", ... },
  "intent": "balance_inquiry",
  "sentiment": "neutral",
  "emotion": { "emoji": "💰", "tone": "neutral" },
  "sessionId": "sess_xxx",
  "timestamp": "2026-04-28T10:30:00.000Z"
}
```

---

## 🔒 What Was Removed (from original Financial Advisor)

| Removed | Replaced With |
|---|---|
| Investment advice | Loan information |
| ROI calculations | Fixed deposit rates |
| Stock/market suggestions | Account balance display |
| CSV financial analysis | Transaction history |
| Risk prediction | Card support & FAQ |

---

## ⚠️ Disclaimer

This is a **demonstration chatbot** using mock data.  
No real banking transactions, balances, or personal data are involved.  
For real banking services, use official bank channels.

---

## 📞 Demo Hotline Reference
- **24/7 Hotline:** 1900
- **International:** +94 11 234 5678
- **Email:** support@ceylonbank.lk
#   a i - c e y b o t  
 