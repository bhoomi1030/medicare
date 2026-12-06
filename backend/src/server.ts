import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function start() {
  try {
    await prisma.$connect();
    app.listen(env.port, () => {
      console.log(`MediCare API server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start MediCare API server:', err);
    process.exit(1);
  }
}

start();
