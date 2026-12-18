import { SESSION_COOKIE_NAME, verifySessionToken } from '../security.js';

export function requireAdmin(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session || !session.adminId) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  req.admin = {
    id: session.adminId,
    email: session.email,
    name: session.name,
  };
  return next();
}
