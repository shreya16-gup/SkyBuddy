import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { getDb } from './db.js';
import { attachAuth, createAuthRouter } from './auth.js';
import { createWeatherRouter } from './routes/weather.js';
import { createLocationsRouter } from './routes/locations.js';
import { createQuestsRouter } from './routes/quests.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(rootDir, '.env') });

export function createApp({ dbPath, authRateLimit } = {}) {
  const db = getDb(dbPath);
  const app = express();

  // Trust reverse-proxy headers (X-Forwarded-For, X-Forwarded-Proto) for HTTPS & rate limiting
  app.set('trust proxy', 1);

  const isProd = process.env.NODE_ENV === 'production';
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Same-origin / server-to-server requests have no Origin header
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        if (!isProd && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true
    })
  );
  app.use(express.json());
  app.use(cookieParser());
  app.use(attachAuth(db));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'skybuddy-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(db, authRateLimit));
  app.use('/api/weather', createWeatherRouter());
  app.use('/api/locations', createLocationsRouter(db));
  app.use('/api/quests', createQuestsRouter(db));

  // Serve built frontend in production or when client/dist exists
  const distDir = path.join(rootDir, 'client', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`SkyBuddy API listening on http://localhost:${port}`);
  });
}
