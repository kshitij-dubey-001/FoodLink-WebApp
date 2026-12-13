import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.foodlink_session;
    if (!token) return res.status(401).json({ message: 'Please sign in first.' });
    if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured yet.' });

    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'foodlink-api', audience: 'foodlink-web' });
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) return res.status(401).json({ message: 'This account is unavailable. Please contact FoodLink support.' });

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or expired. Please sign in again.' });
  }
}

export function allowRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Your account does not have permission to do that.' });
    }
    next();
  };
}
