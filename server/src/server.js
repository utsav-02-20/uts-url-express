import { pool } from './config/db.js';
import { env } from './config/env.js';
import { redis } from './config/redis.js';
import { startClickFlush, stopClickFlush } from './services/click.service.js';
import app from './app.js';

const server = app.listen(env.PORT, () => {
  console.log(`Server listening on ${env.BASE_URL} (port ${env.PORT})`);
  startClickFlush();
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  stopClickFlush();
  server.close(async () => {
    try {
      redis.disconnect();
      await pool.end();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
