// server.js — CeylonBank Chatbot Backend
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const chatRoutes = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Security & Middleware ──────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10kb' }));

// Rate limiter — 60 requests/minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'Too many requests. Please wait a moment before trying again.' }
});
app.use('/api/', limiter);

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/chat', chatRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'CeylonBank Virtual Banking Assistant API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      chat: 'POST /api/chat',
      suggestions: 'GET /api/chat/suggestions',
      health: 'GET /api/chat/health'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'An internal error occurred.' });
});

app.listen(PORT, () => {
  console.log(`\n🏦 CeylonBank Chatbot API running on http://localhost:${PORT}`);
  console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🤖 AI Integration: ${process.env.HUGGINGFACE_API_KEY ? 'HuggingFace' : process.env.OPENAI_API_KEY ? 'OpenAI' : 'Rule-based (no API key configured)'}\n`);
});

module.exports = app;
