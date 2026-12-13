import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const cookieName = 'foodlink_session';
const oneWeek = 7 * 24 * 60 * 60 * 1000;
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Wait a little and try again.' }
});

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, organization: user.organization || '' };
}

function createSessionCookie(res, user) {
  const token = jwt.sign(
    { sub: user.id },
    process.env.JWT_SECRET,
    { expiresIn: '7d', issuer: 'foodlink-api', audience: 'foodlink-web' }
  );
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: oneWeek,
    path: '/api'
  });
}

function authSetupReady(res) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    res.status(503).json({ message: 'Authentication is not configured. Add a long JWT_SECRET to .env.' });
    return false;
  }
  return true;
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    if (!authSetupReady(res)) return;
    const { name, email, password, role, organization = '' } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (cleanName.length < 2 || cleanName.length > 80) return res.status(400).json({ message: 'Name must be between 2 and 80 characters.' });
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail) || cleanEmail.length > 160) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' });
    if (!['donor', 'ngo'].includes(role)) return res.status(400).json({ message: 'Choose Donor or NGO. Admin accounts are created separately.' });
    if (typeof organization !== 'string' || organization.length > 120) return res.status(400).json({ message: 'Organization name must be under 120 characters.' });

    const user = await User.create({ name: cleanName, email: cleanEmail, password, role, organization: organization.trim() });
    createSessionCookie(res, user);
    res.status(201).json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    if (!authSetupReady(res)) return;
    const { email, password } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || typeof password !== 'string') return res.status(400).json({ message: 'Enter your email and password.' });
    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user || !(await user.verifyPassword(password)) || !user.isActive) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    createSessionCookie(res, user);
    res.json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api'
  });
  res.json({ message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: safeUser(req.user) }));

export default router;
