// backend/routes/banking-intents.js
// Banking intent detection + structured response generation.
//
// This module handles BANKING ACTIONS only — balance, transactions, loans,
// FDs, cards, branches, account opening, password reset, complaints, FAQs.
// Casual conversation (greetings, "how are you", thanks, goodbye, name) is
// handled separately by utils/smalltalk.js.
//
// Intent matching uses the lemmatizer so "What loans?", "loans available",
// "tell me about borrowing" all resolve to the same intent.

const {
  customers, transactions, loanProducts, fixedDepositProducts,
  branches, accountTypes, faqs
} = require('../data/mock-banking-data');
const { lemmaMatches, lemmatize } = require('../utils/lemmatizer');

// Intent definitions. Patterns are short keywords/phrases — the lemmatizer
// handles plurals, abbreviations, casing, and word order.
//
// Order matters: more specific intents must come before broader ones.
// "lost card" should hit card_support, not just "card".
const INTENTS = [
  {
    name: 'fraud_alert',
    // Highest priority — fraud signals jump the queue.
    patterns: ['fraud', 'unauthorized', 'unauthorised', 'stolen', 'hacked',
               'phishing', 'scam', 'suspicious transaction'],
  },
  {
    name: 'password_reset',
    patterns: ['forgot password', 'reset password', 'change password',
               'forgot pin', 'reset pin', 'unlock account', 'login issue',
               'cant login', 'internet banking password'],
  },
  {
    name: 'complaint',
    patterns: ['complaint', 'complain', 'dispute', 'wrong charge', 'not working'],
  },
  {
    name: 'balance_inquiry',
    patterns: ['balance', 'how much money', 'available fund'],
  },
  {
    name: 'transaction_history',
    patterns: ['transaction', 'recent activity', 'statement', 'spending', 'last payment'],
  },
  {
    name: 'transfer_money',
    patterns: ['transfer', 'send money', 'remit', 'wire', 'cefts', 'slips'],
  },
  {
    name: 'card_support',
    patterns: ['card', 'cvv', 'pin', 'atm card'],
  },
  {
    name: 'loan_info',
    // "loan" / "loans" / "borrowing" all stem to "loan" via SYNONYMS
    patterns: ['loan', 'emi', 'mortgage'],
  },
  {
    name: 'fixed_deposit',
    // "fd" / "fds" / "deposits" all stem to "deposit" via SYNONYMS
    patterns: ['deposit', 'fd rate', 'term deposit', 'savings rate'],
  },
  {
    name: 'account_opening',
    patterns: ['open account', 'new account', 'create account', 'apply account'],
  },
  {
    name: 'branch_location',
    patterns: ['branch', 'nearest', 'atm', 'location', 'address'],
  },
  {
    name: 'customer_support',
    // "talk to a human", "contact you", "customer care", "support number"
    patterns: ['customer support', 'customer care', 'customer service',
               'contact support', 'contact you', 'talk to agent',
               'talk to a human', 'speak to someone', 'speak to a person',
               'help desk', 'helpline', 'hotline', 'call center', 'contact number',
               'phone number', 'contact detail'],
  },
  {
    name: 'banking_services',
    // Generic "what do you do / offer / provide" overview. Placed LATE so
    // specific service intents (card, loan, transfer…) always win first.
    // "What services do you provide?" → meaningful lemmas: service, provide.
    patterns: ['service', 'what you offer', 'what do you offer',
               'what you provide', 'what do you provide', 'what can i do here',
               'list of service', 'available service'],
  },
  {
    name: 'faq',
    patterns: ['faq', 'fees', 'charges', 'working hours', 'banking hours'],
  },
];

function detectIntent(message) {
  if (!message) return 'unknown';
  for (const intent of INTENTS) {
    if (intent.patterns.some(p => lemmaMatches(message, p))) {
      return intent.name;
    }
  }
  return 'unknown';
}

function generateResponse(intent, message, sessionData = {}) {
  switch (intent) {
    case 'fraud_alert':
      return {
        type: 'fraud_alert',
        message: "🚨 **This sounds urgent.** If you suspect fraud or unauthorized access, please act immediately:",
        actions: [
          "📞 **Call 1900 NOW (24/7)** — block your card and freeze the account",
          "💳 Don't enter any further OTPs or click suspicious links",
          "📧 Email **fraud@ceylonbank.lk** with details",
          "🏦 Visit your nearest branch with your ID for in-person verification",
        ],
        emergency: "Time matters with fraud — every minute counts. Call **1900** right now if you haven't already.",
        suggestions: ["Block My Card", "Find Nearest Branch", "Talk to Agent"],
      };

    case 'balance_inquiry': {
      const customer = customers["ACC001"];
      return {
        type: 'balance',
        message: "Here is your account summary:",
        data: {
          accountHolder: customer.name,
          accountNumber: customer.id,
          accountType: customer.accountType,
          balance: customer.balance.toLocaleString('en-LK', { style: 'currency', currency: 'LKR' }),
          status: customer.accountStatus,
          branch: customer.branch,
          lastUpdated: new Date().toLocaleDateString('en-LK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        },
        note: "⚠️ *This is a demo balance. Always verify your balance through official banking channels.*",
        suggestions: ["View Recent Transactions", "Transfer Money", "View Card Details"],
      };
    }

    case 'transaction_history': {
      const txns = transactions["ACC001"].slice(0, 6);
      return {
        type: 'transactions',
        message: "Here are your recent transactions:",
        transactions: txns,
        suggestions: ["Check Balance", "Download Statement", "Dispute a Transaction"],
      };
    }

    case 'transfer_money':
      return {
        type: 'transfer_info',
        message: "Here's how you can transfer money:",
        transferModes: [
          { name: "CEFTS (Instant Transfer)", description: "Transfer within Sri Lanka instantly, 24/7", limit: "Up to LKR 10,000,000 per transaction", fee: "Free", time: "Instant" },
          { name: "SLIPS", description: "Standard inter-bank transfer", limit: "Up to LKR 5,000,000", fee: "LKR 25 per transaction", time: "Same day / Next business day" },
          { name: "International Wire Transfer (SWIFT)", description: "Send money abroad", limit: "Subject to exchange regulations", fee: "From LKR 1,500", time: "2-5 business days" },
        ],
        steps: "To initiate a transfer:\n1. Log in to **Internet Banking** or **Mobile App**\n2. Go to **Funds Transfer**\n3. Enter beneficiary details\n4. Enter amount & confirm with OTP",
        note: "⚠️ *Transfers in this demo are simulated. Use official banking channels for real transactions.*",
        suggestions: ["Check Balance", "View Transactions", "Add Beneficiary Help"],
      };

    case 'card_support': {
      const card = customers["ACC001"].cards[0];
      return {
        type: 'card_info',
        message: "Here's information about your card and support options:",
        cardDetails: {
          type: card.type + " Card",
          number: card.number,
          network: card.network,
          status: card.status,
          expiry: card.expiry,
        },
        actions: [
          "🔒 Block/Unblock Card — Call **1900** or use Mobile App",
          "📌 Change Card PIN — Use any CeylonBank ATM or Mobile App",
          "💳 Increase Limit — Visit branch or call 1900",
          "🔄 Request Replacement Card — Call 1900 or visit branch",
          "📋 View Card Transactions — Log in to Internet Banking",
        ],
        emergency: "**Lost or Stolen Card?** Call **1900** immediately (24/7) to block your card.",
        suggestions: ["Block My Card", "Change PIN Help", "Credit Card Info", "View Transactions"],
      };
    }

    case 'loan_info':
      return {
        type: 'loan_products',
        message: "We offer a range of loan products to meet your needs:",
        loans: loanProducts,
        steps: "**How to Apply:**\n1. Visit any branch or apply online at ceylonbank.lk\n2. Submit required documents\n3. Loan officer will review your application\n4. Approval & disbursement within stated timeline",
        note: "💡 *Interest rates are indicative and subject to change based on your credit profile.*",
        suggestions: ["Personal Loan", "Home Loan", "Vehicle Loan", "Loan EMI Calculator"],
      };

    case 'banking_services':
      return {
        type: 'banking_services',
        message:
          "Welcome to **CeylonBank**! 🏦 Here are the services I can help you with:\n\n" +
          "💰 **Account Balance** — check your current balance\n" +
          "📋 **Transaction History** — view recent activity\n" +
          "💸 **Money Transfers** — CEFTS, SLIPS & international wires\n" +
          "💳 **Card Services** — block, replace or manage your cards\n" +
          "🏠 **Loans** — personal, home, vehicle & education loans\n" +
          "📈 **Fixed Deposits** — competitive interest rates\n" +
          "🏦 **Account Opening** — savings, current & minor accounts\n" +
          "📍 **Branch & ATM Locator** — find your nearest branch\n" +
          "🔐 **Password / PIN Reset** — secure account recovery\n" +
          "📞 **24/7 Customer Support** — hotline 1900\n\n" +
          "Just tell me what you need, or pick an option below.",
        suggestions: ["Check Balance", "Transfer Money", "Loan Information",
                      "Open Account", "Card Support"],
      };

    case 'customer_support':
      return {
        type: 'complaint',   // reuse the channels renderer in the frontend
        message: "You can reach our customer support team anytime through these channels:",
        channels: [
          "📞 **24/7 Hotline:** 1900 or +94 11 234 5678",
          "📧 **Email:** support@ceylonbank.lk",
          "💬 **Live Chat:** Available on ceylonbank.lk and the Mobile App",
          "🏦 **Visit a Branch:** Speak to a relationship manager in person",
          "📝 **Online Form:** ceylonbank.lk/contact",
        ],
        responseTime: "Our hotline is available **24 hours a day, 7 days a week**. Email queries are answered within **24 hours**.",
        tip: "For lost/stolen cards or suspected fraud, call **1900** immediately for instant assistance.",
        suggestions: ["Find Nearest Branch", "Report Fraud", "Card Support", "Banking FAQs"],
      };

    case 'fixed_deposit':
      return {
        type: 'fd_rates',
        message: "Here are our current Fixed Deposit (FD) interest rates:",
        fdRates: fixedDepositProducts,
        features: [
          "✅ Guaranteed returns — no market risk",
          "✅ Auto-renewal option available",
          "✅ Premature withdrawal allowed (with penalty)",
          "✅ Loan against FD up to 90% of deposit value",
          "✅ Available for individuals, minors, and companies",
        ],
        howToOpen: "Open an FD via Internet Banking, Mobile App, or visit any branch.",
        note: "💡 *Rates are per annum and subject to change. Senior citizens get an additional 0.25% p.a.*",
        suggestions: ["Open FD Now", "Calculate FD Returns", "Other Investment Options"],
      };

    case 'account_opening':
      return {
        type: 'account_types',
        message: "We offer several account types to suit your needs:",
        accounts: accountTypes,
        process: "**Account Opening Process:**\n1. Choose your account type\n2. Visit any branch OR apply online\n3. Submit KYC documents\n4. Make initial deposit\n5. Receive account details within 24 hours",
        online: "📱 You can also apply online at **ceylonbank.lk/open-account** — takes under 10 minutes!",
        suggestions: ["Savings Account", "Current Account", "Required Documents", "Find Nearest Branch"],
      };

    case 'branch_location':
      return {
        type: 'branches',
        message: "Here are our branch locations across Sri Lanka:",
        branches: branches,
        note: "All branches have ATM facilities. Select branches offer extended hours.",
        hotline: "📞 For directions or appointments, call **1900** (24/7)",
        suggestions: ["ATM Locations", "Colombo Branches", "Contact a Branch", "Banking Hours"],
      };

    case 'password_reset':
      return {
        type: 'password_help',
        message: "Here's how you can reset your Internet Banking password or PIN:",
        methods: [
          { method: "Via Internet Banking Portal", steps: ["Go to ceylonbank.lk", "Click 'Forgot Password'", "Enter your NIC and registered mobile number", "Enter OTP received via SMS", "Set your new password"] },
          { method: "Via Mobile App", steps: ["Open CeylonBank App", "Tap 'Forgot PIN/Password'", "Verify identity with OTP", "Set new PIN/Password"] },
          { method: "Via ATM (PIN Reset Only)", steps: ["Insert your card at any CeylonBank ATM", "Select 'Change PIN'", "Enter current PIN (if known) or use OTP option", "Set new 4-digit PIN"] },
          { method: "Visit Branch", steps: ["Bring original NIC/Passport", "Visit any CeylonBank branch", "Fill the password reset form", "Password reset within 1 business hour"] },
        ],
        emergency: "🔐 Account locked? Call **1900** immediately for instant assistance.",
        suggestions: ["Internet Banking Help", "Mobile App Help", "Security Tips", "Contact Support"],
      };

    case 'complaint':
      return {
        type: 'complaint',
        message: "Here's how to get your issue resolved quickly:",
        channels: [
          "📞 **Call Center (24/7):** 1900 or +94 11 234 5678",
          "📧 **Email:** support@ceylonbank.lk",
          "💬 **Live Chat:** Available on ceylonbank.lk and Mobile App",
          "🏦 **Visit Branch:** Speak to a relationship manager",
          "📝 **Online Complaint:** ceylonbank.lk/complaints",
        ],
        responseTime: "Complaints are resolved within **3-5 business days**. Urgent issues (fraud, unauthorized transactions) are handled within **24 hours**.",
        tip: "For fraud or unauthorized transactions, call **1900** immediately and request card blocking.",
        suggestions: ["Report Fraud", "Dispute Transaction", "Escalate Complaint", "Talk to Agent"],
      };

    case 'faq':
      return {
        type: 'faq',
        message: "Here are answers to frequently asked questions:",
        faqs: faqs,
        tip: "Didn't find your answer? Type your question and I'll do my best to help!",
        suggestions: ["Banking Hours", "Reset Password", "Card Help", "Loan Info"],
      };

    default:
      return {
        type: 'fallback',
        message:
          "I'm sorry, I currently don't have information about that specific banking request. " +
          "I'm a banking assistant, so I can help you with the services below:",
        suggestions: [
          "Check Account Balance", "Recent Transactions", "Transfer Money",
          "Card Support", "Loan Information", "Fixed Deposit Rates",
          "Open New Account", "Find Branch Location", "Password Reset", "Banking FAQs",
        ],
        tip: "You can also call us at **1900** (24/7) or visit your nearest branch for personalized assistance.",
      };
  }
}

module.exports = { detectIntent, generateResponse, INTENTS };
