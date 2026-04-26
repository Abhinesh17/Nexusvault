require('dotenv').config();
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const path     = require('path');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['http://localhost:3000','http://127.0.0.1:3000','http://localhost:5000','http://127.0.0.1:5000','http://localhost:5500','http://127.0.0.1:5500','null'],
  credentials: true
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend (index.html and any static assets) directly from same origin
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));

// API routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/documents', require('./routes/documents'));
app.get('/api/health', (_req, res) => res.json({ success: true, message: 'NEXUSvault API running' }));

// API 404 (only for /api/*)
app.use('/api', (_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// SPA fallback: any other GET -> index.html
app.get('*', (_req, res) => res.sendFile(path.join(FRONTEND_DIR, 'index.html')));

app.use((err, _req, res, _next) => { console.error('ERROR:', err.message); res.status(500).json({ success: false, message: err.message }); });

async function start() {
  let uri = process.env.MONGO_URI;
  let usingMemory = false;

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log('MongoDB connected');
  } catch (_) {
    console.log('Local MongoDB not found — starting in-memory MongoDB...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    await mongoose.connect(uri);
    usingMemory = true;
    console.log('In-memory MongoDB connected');
  }

  // Auto-seed when using in-memory DB
  if (usingMemory) {
    try { await require('./seed')(); } catch (e) { console.log('Seed note:', e.message); }
  }

  app.listen(PORT, () => console.log(`NEXUSvault -> http://localhost:${PORT}`));
}

start();
