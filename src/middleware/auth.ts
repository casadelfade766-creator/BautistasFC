import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/session.ts';

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  username: string;
  provider: 'password' | 'google';
}

export interface AuthRequest extends Request {
  authUser?: VerifiedAuthUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesión requerida. Inicia sesión para continuar.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token de sesión vacío.' });
    return;
  }

  if (token.startsWith('bfc1.')) {
    const custom = verifySessionToken(token);
    if (!custom) {
      res.status(401).json({ error: 'Tu sesión ha expirado. Vuelve a iniciar sesión.' });
      return;
    }
    req.authUser = {
      uid: custom.uid,
      email: custom.email,
      username: custom.username,
      provider: 'password',
    };
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').trim().toLowerCase();
    const fallbackName = email ? email.split('@')[0] : 'Socio';
    const username =
      typeof decoded.name === 'string' && decoded.name.trim().length > 0
        ? decoded.name.trim().slice(0, 28)
        : fallbackName;

    req.authUser = {
      uid: decoded.uid,
      email,
      username,
      provider: 'google',
    };
    next();
  } catch (error) {
    console.error('Error verifying auth token:', error);
    res.status(401).json({ error: 'Sesión no válida. Inicia sesión de nuevo.' });
  }
};
