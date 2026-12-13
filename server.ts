import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  AuthConflictError,
  claimGuestPackForUid,
  findUserByEmail,
  getCollectionStateByUid,
  openPackForUid,
  registerPasswordUser,
  upsertGoogleUser,
} from './src/db/collections.ts';
import { hashPassword, signSessionToken, verifyPassword } from './src/lib/session.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/auth/register', async (req, res) => {
    try {
      const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const rawEmail =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

      if (rawUsername.length < 2 || rawUsername.length > 24) {
        res
          .status(400)
          .json({ error: 'El nombre de usuario debe tener entre 2 y 24 caracteres.' });
        return;
      }
      if (!EMAIL_REGEX.test(rawEmail) || rawEmail.length > 160) {
        res.status(400).json({ error: 'Introduce un correo electrónico válido.' });
        return;
      }
      if (rawPassword.length < 6 || rawPassword.length > 128) {
        res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
        return;
      }

      const uid = `local_${crypto.randomUUID()}`;
      const passwordHash = await hashPassword(rawPassword);
      const user = await registerPasswordUser({
        uid,
        email: rawEmail,
        username: rawUsername,
        passwordHash,
      });

      const token = signSessionToken({
        uid: user.uid,
        email: user.email,
        username: user.username,
      });

      const collection = await getCollectionStateByUid(user.uid);
      res.status(201).json({ token, collection });
    } catch (error: unknown) {
      if (error instanceof AuthConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Register error:', error);
      res.status(500).json({ error: 'No se pudo crear la cuenta en este momento.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawEmail =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!EMAIL_REGEX.test(rawEmail) || !rawPassword) {
        res.status(400).json({ error: 'Introduce correo electrónico y contraseña válidos.' });
        return;
      }

      const user = await findUserByEmail(rawEmail);
      if (!user) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }
      if (!user.passwordHash) {
        res.status(401).json({
          error: 'Esta cuenta se creó con Google. Usa el botón Continuar con Google.',
        });
        return;
      }

      const ok = await verifyPassword(rawPassword, user.passwordHash);
      if (!ok) {
        res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
        return;
      }

      const token = signSessionToken({
        uid: user.uid,
        email: user.email,
        username: user.username,
      });

      const collection = await getCollectionStateByUid(user.uid);
      res.json({ token, collection });
    } catch (error: unknown) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Error al iniciar sesión. Inténtalo de nuevo.' });
    }
  });

  app.post('/api/auth/google-sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.provider !== 'google') {
        res.status(400).json({ error: 'Solo válido para cuentas autenticadas con Google.' });
        return;
      }
      await upsertGoogleUser({
        uid: authUser.uid,
        email: authUser.email,
        username: authUser.username,
      });
      const collection = await getCollectionStateByUid(authUser.uid);
      res.json({ collection });
    } catch (error: unknown) {
      if (error instanceof AuthConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Google sync error:', error);
      res.status(500).json({ error: 'No se pudo sincronizar la sesión de Google.' });
    }
  });

  app.get('/api/collection', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      let collection = await getCollectionStateByUid(authUser.uid);
      if (!collection && authUser.provider === 'google') {
        await upsertGoogleUser({
          uid: authUser.uid,
          email: authUser.email,
          username: authUser.username,
        });
        collection = await getCollectionStateByUid(authUser.uid);
      }
      if (!collection) {
        res.status(404).json({ error: 'Cuenta no encontrada.' });
        return;
      }
      res.json({ collection });
    } catch (error: unknown) {
      if (error instanceof AuthConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Get collection error:', error);
      res.status(500).json({ error: 'No se pudo cargar tu álbum oficial.' });
    }
  });

  app.post('/api/packs/open', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.provider === 'google') {
        await upsertGoogleUser({
          uid: authUser.uid,
          email: authUser.email,
          username: authUser.username,
        });
      }
      const result = await openPackForUid(authUser.uid);
      if (result.cooldownLocked) {
        res.status(429).json({
          error: 'Debes esperar a que termine el temporizador de 5 horas.',
          cooldownLocked: true,
          lastPackOpenedAt: result.lastPackOpenedAt,
          remainingMs: result.remainingMs,
          serverNow: result.serverNow,
        });
        return;
      }
      res.json(result);
    } catch (error: unknown) {
      console.error('Open pack error:', error);
      res.status(500).json({ error: 'No se pudo abrir el sobre en el servidor.' });
    }
  });

  app.post('/api/collection/claim-guest-pack', requireAuth, async (req: AuthRequest, res) => {
    try {
      const authUser = req.authUser!;
      if (authUser.provider === 'google') {
        await upsertGoogleUser({
          uid: authUser.uid,
          email: authUser.email,
          username: authUser.username,
        });
      }
      const cardIds = Array.isArray(req.body?.cardIds) ? req.body.cardIds : [];
      if (cardIds.length !== 5) {
        res.status(400).json({ error: 'Se requieren exactamente 5 cartas válidas para guardar.' });
        return;
      }

      const result = await claimGuestPackForUid(authUser.uid, cardIds);
      if (result.cooldownLocked) {
        res.status(429).json({
          error: 'Tu cuenta ya abrió un sobre en las últimas 5 horas.',
          cooldownLocked: true,
          lastPackOpenedAt: result.lastPackOpenedAt,
          remainingMs: result.remainingMs,
          serverNow: result.serverNow,
        });
        return;
      }
      res.json(result);
    } catch (error: unknown) {
      console.error('Claim guest pack error:', error);
      res.status(500).json({ error: 'No se pudieron guardar las 5 cartas en tu cuenta.' });
    }
  });

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bautistas FC server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
