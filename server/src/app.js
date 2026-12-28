import cookieParser from 'cookie-parser';
import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import redirectRoutes from './routes/redirect.routes.js';
import urlRoutes from './routes/url.routes.js';

const app = express();

app.set('trust proxy', 1);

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
