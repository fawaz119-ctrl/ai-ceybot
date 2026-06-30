// mock-banking-data.js
// Simulated banking data for chatbot demo purposes

const customers = {
  "ACC001": {
    id: "ACC001",
    name: "Ashan Fernando",
    email: "ashan@email.com",
    phone: "+94 71 234 5678",
    accountType: "Savings",
    balance: 285450.75,
    currency: "LKR",
    accountStatus: "Active",
    ifsc: "CEYB0001234",
    branch: "Colombo Main",
    openedDate: "2019-03-15",
    cards: [
      {
        type: "Debit",
        number: "**** **** **** 4521",
        status: "Active",
        expiry: "09/27",
        network: "Visa"
      }
    ]
  },
  "ACC002": {
    id: "ACC002",
    name: "Nimali Perera",
    email: "nimali@email.com",
    phone: "+94 77 987 6543",
    accountType: "Current",
    balance: 1250800.00,
    currency: "LKR",
    accountStatus: "Active",
    ifsc: "CEYB0001234",
    branch: "Kandy",
    openedDate: "2017-08-20",
    cards: [
      {
        type: "Debit",
        number: "**** **** **** 7832",
        status: "Active",
        expiry: "03/26",
        network: "Mastercard"
      },
      {
        type: "Credit",
        number: "**** **** **** 1109",
        status: "Active",
        expiry: "11/28",
        network: "Visa",
        creditLimit: 250000,
        outstanding: 45200
      }
    ]
  }
};

const transactions = {
  "ACC001": [
    { id: "TXN10045", date: "2025-04-27", description: "Salary Credit - ABC Company", amount: 125000, type: "credit", balance: 285450.75 },
    { id: "TXN10044", date: "2025-04-25", description: "Online Transfer - Nimali P.", amount: -15000, type: "debit", balance: 160450.75 },
    { id: "TXN10043", date: "2025-04-23", description: "Bill Payment - CEB Electricity", amount: -4850, type: "debit", balance: 175450.75 },
    { id: "TXN10042", date: "2025-04-20", description: "ATM Withdrawal - Colombo 03", amount: -10000, type: "debit", balance: 180300.75 },
    { id: "TXN10041", date: "2025-04-18", description: "POS Purchase - Keells Super", amount: -3250, type: "debit", balance: 190300.75 },
    { id: "TXN10040", date: "2025-04-15", description: "Online Transfer Received - Kamal S.", amount: 20000, type: "credit", balance: 193550.75 },
    { id: "TXN10039", date: "2025-04-10", description: "Bill Payment - Dialog Mobile", amount: -2200, type: "debit", balance: 173550.75 },
    { id: "TXN10038", date: "2025-04-05", description: "Interest Credit - Monthly", amount: 1200, type: "credit", balance: 175750.75 }
  ],
  "ACC002": [
    { id: "TXN20033", date: "2025-04-27", description: "Business Payment Received - XYZ Ltd", amount: 500000, type: "credit", balance: 1250800.00 },
    { id: "TXN20032", date: "2025-04-24", description: "Supplier Payment - Green Co.", amount: -85000, type: "debit", balance: 750800.00 },
    { id: "TXN20031", date: "2025-04-21", description: "Online Transfer - Rent Payment", amount: -50000, type: "debit", balance: 835800.00 },
    { id: "TXN20030", date: "2025-04-19", description: "POS Purchase - Abans Electronics", amount: -22500, type: "debit", balance: 885800.00 },
    { id: "TXN20029", date: "2025-04-15", description: "ATM Withdrawal", amount: -20000, type: "debit", balance: 908300.00 }
  ]
};

const loanProducts = [
  {
    type: "Personal Loan",
    minAmount: 50000,
    maxAmount: 2000000,
    minTenure: 12,
    maxTenure: 60,
    interestRate: "14% - 18% p.a.",
    processingFee: "1% of loan amount",
    eligibility: "Salaried employees with minimum 1 year service. Minimum monthly income LKR 30,000.",
    documents: ["NIC/Passport", "Last 3 months salary slips", "Bank statements 6 months", "Employment confirmation letter"],
    disbursalTime: "3-5 business days"
  },
  {
    type: "Home Loan",
    minAmount: 500000,
    maxAmount: 25000000,
    minTenure: 60,
    maxTenure: 300,
    interestRate: "10% - 13% p.a.",
    processingFee: "0.5% of loan amount",
    eligibility: "Minimum age 21, maximum 60 at maturity. Minimum monthly income LKR 75,000.",
    documents: ["NIC/Passport", "Income proof", "Property documents", "6 months bank statements", "Property valuation report"],
    disbursalTime: "7-14 business days"
  },
  {
    type: "Vehicle Loan",
    minAmount: 250000,
    maxAmount: 8000000,
    minTenure: 12,
    maxTenure: 84,
    interestRate: "12% - 16% p.a.",
    processingFee: "1.5% of loan amount",
    eligibility: "Minimum age 21. Stable income source required. Vehicle not older than 5 years.",
    documents: ["NIC/Passport", "Income proof", "Vehicle registration", "Insurance documents", "3 months bank statements"],
    disbursalTime: "2-4 business days"
  },
  {
    type: "Education Loan",
    minAmount: 100000,
    maxAmount: 5000000,
    minTenure: 12,
    maxTenure: 120,
    interestRate: "11% - 15% p.a.",
    processingFee: "0.75% of loan amount",
    eligibility: "Student or parent/guardian. Admission confirmation to recognized institution required.",
    documents: ["NIC/Passport", "Admission letter", "Fee structure", "Co-borrower income proof", "Academic records"],
    disbursalTime: "5-7 business days"
  }
];

const fixedDepositProducts = [
  { tenure: "1 month", interestRate: "6.50%", minAmount: 5000 },
  { tenure: "3 months", interestRate: "7.25%", minAmount: 5000 },
  { tenure: "6 months", interestRate: "8.00%", minAmount: 5000 },
  { tenure: "12 months", interestRate: "9.50%", minAmount: 10000 },
  { tenure: "24 months", interestRate: "10.25%", minAmount: 10000 },
  { tenure: "36 months", interestRate: "10.75%", minAmount: 25000 },
  { tenure: "60 months", interestRate: "11.00%", minAmount: 25000 }
];

const branches = [
  { id: "BR001", name: "Colombo Main Branch", address: "No. 15, Sir James Peiris Mawatha, Colombo 02", phone: "+94 11 234 5678", hours: "Mon-Fri: 9AM-3PM, Sat: 9AM-1PM", atm: true, services: ["All Services"] },
  { id: "BR002", name: "Kandy City Branch", address: "No. 42, Dalada Veediya, Kandy", phone: "+94 81 222 3456", hours: "Mon-Fri: 9AM-3PM, Sat: 9AM-12PM", atm: true, services: ["All Services"] },
  { id: "BR003", name: "Galle Branch", address: "No. 7, Gamini Mawatha, Galle", phone: "+94 91 234 5678", hours: "Mon-Fri: 9AM-3PM", atm: true, services: ["Savings, Current, Loans"] },
  { id: "BR004", name: "Negombo Branch", address: "No. 23, Rajapaksa Mawatha, Negombo", phone: "+94 31 222 7890", hours: "Mon-Fri: 9AM-3PM, Sat: 9AM-1PM", atm: true, services: ["All Services"] },
  { id: "BR005", name: "Jaffna Branch", address: "No. 88, Stanley Road, Jaffna", phone: "+94 21 222 1234", hours: "Mon-Fri: 9AM-3PM", atm: true, services: ["All Services"] }
];

const accountTypes = [
  {
    type: "Savings Account",
    minBalance: 1000,
    interestRate: "3.5% - 5% p.a.",
    features: ["Free debit card", "Internet banking", "Mobile app access", "Monthly e-statements", "Free fund transfers"],
    documents: ["NIC or Passport", "Recent utility bill (address proof)", "2 passport photos", "Initial deposit of LKR 1,000"]
  },
  {
    type: "Current Account",
    minBalance: 10000,
    interestRate: "No interest",
    features: ["Unlimited transactions", "Cheque book", "Overdraft facility", "Internet banking", "Dedicated relationship manager"],
    documents: ["NIC or Passport", "Address proof", "2 passport photos", "Business registration (if applicable)", "Initial deposit of LKR 10,000"]
  },
  {
    type: "Minor Savings Account",
    minBalance: 500,
    interestRate: "5% - 6% p.a.",
    features: ["Higher interest rate", "No charges", "Education savings benefits", "Guardian access"],
    documents: ["Child's birth certificate", "Guardian's NIC", "Address proof", "Initial deposit of LKR 500"]
  }
];

const faqs = [
  { q: "What are banking hours?", a: "Most branches operate Monday to Friday, 9:00 AM to 3:00 PM. Some branches also open on Saturdays from 9:00 AM to 1:00 PM." },
  { q: "How do I reset my internet banking password?", a: "You can reset your password via: 1) Internet banking portal - click 'Forgot Password', 2) Mobile app - use 'Reset PIN/Password' option, 3) Visit any branch with your NIC, or 4) Call our 24/7 hotline at 1900." },
  { q: "What is the daily ATM withdrawal limit?", a: "The standard daily ATM withdrawal limit is LKR 100,000 for debit cards. This can be increased up to LKR 250,000 by contacting your branch." },
  { q: "How do I report a lost or stolen card?", a: "Immediately call our 24/7 card hotline at 1900 or +94 11 234 5678. You can also block your card instantly via our mobile app under Card Settings." },
  { q: "What are the charges for online transfers?", a: "CEFTS (instant) transfers up to LKR 1,000,000 are free. SLIPS transfers cost LKR 25 per transaction. International wire transfers start from LKR 1,500." }
];

module.exports = { customers, transactions, loanProducts, fixedDepositProducts, branches, accountTypes, faqs };
