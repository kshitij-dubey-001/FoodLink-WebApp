import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import donationRoutes from './routes/donations.js';
import adminRoutes from './routes/admin.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('Production requires MONGODB_URI and a JWT_SECRET of at least 32 characters.');
}
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET is not set. Authentication will return a setup error.');
if (isProduction) app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
const allowedOrigins = new Set([
  process.env.CLIENT_ORIGIN,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4000',
  'http://127.0.0.1:4000'
].filter(Boolean));
app.use(cors({
  origin(origin, callback) {
    const trustedLocalDev = !isProduction && typeof origin === 'string' &&
      /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/i.test(origin);
    if (!origin || allowedOrigins.has(origin) || trustedLocalDev) return callback(null, true);
    return callback(new Error('This website origin is not allowed by the API.'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use(mongoSanitize()); // Removes Mongo operators such as $gt from user-submitted objects.
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 240, standardHeaders: 'draft-8', legacyHeaders: false });
app.use('/api', generalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: 'Database is not connected. Add MONGODB_URI to .env and restart the server.' });
  }
  next();
});
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));
const clientDist = path.resolve(here, '../dist');
app.use(express.static(clientDist, { index: false }));
app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html'), error => {
  if (error) res.status(404).send('FoodLink is running. Start the Vite client with npm run client:dev.');
}));
app.use((error, _req, res, _next) => {
  console.error(error.message);
  if (error?.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
  if (error?.name === 'ValidationError') return res.status(400).json({ message: Object.values(error.errors).map(item => item.message).join(' ') });
  if (error?.message?.includes('origin is not allowed')) return res.status(403).json({ message: 'This website is not allowed to use the API.' });
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

app.listen(port, '0.0.0.0', () => console.log(`FoodLink API listening on port ${port}`));
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI, { dbName: 'foodlink', serverSelectionTimeoutMS: 8000 })
    .then(() => console.log('Connected to MongoDB.'))
    .catch(error => console.error('MongoDB connection failed:', error.message));
} else {
  console.warn('No MONGODB_URI set. Preview works; account and donation API calls are disabled.');
}
