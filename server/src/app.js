import cookieParser from 'cookie-parser';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import redirectRoutes from './routes/redirect.routes.js';
import urlRoutes from './routes/url.routes.js';

const app = express();

app.set('trust proxy', 1);

if (env.CLIENT_ORIGINS.length > 0) {
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && env.CLIENT_ORIGINS.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Vary', 'Origin');
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }
    next();
  });
}

app.use(express.json());
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/api/urls', urlRoutes);
app.use('/', redirectRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
