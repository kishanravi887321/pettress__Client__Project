import { createServer } from 'node:http';
import app from './app.js';
import { env } from './config/env.js';

const server = createServer(app);
const shutdownTimeoutMs = 10_000;
let isShuttingDown = false;

server.listen(env.port, () => {
  console.info(JSON.stringify({
    level: 'info',
    message: 'Server listening.',
    port: env.port,
    environment: env.nodeEnv,
  }));
});

server.on('error', (error) => {
  console.error(JSON.stringify({
    level: 'error',
    message: 'Server failed to start.',
    error: error.message,
  }));
  process.exitCode = 1;
});

function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.info(JSON.stringify({ level: 'info', message: 'Shutting down.', signal }));

  const timeout = setTimeout(() => {
    console.error(JSON.stringify({
      level: 'error',
      message: 'Graceful shutdown timed out.',
    }));
    server.closeAllConnections();
    process.exit(1);
  }, shutdownTimeoutMs);
  timeout.unref();

  server.close((error) => {
    clearTimeout(timeout);
    if (error) {
      console.error(JSON.stringify({
        level: 'error',
        message: 'Server shutdown failed.',
        error: error.message,
      }));
      process.exitCode = 1;
      return;
    }

    process.exitCode = 0;
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (error) => {
  console.error(JSON.stringify({
    level: 'fatal',
    message: error.message,
    stack: error.stack,
  }));
  server.close(() => process.exit(1));
  setTimeout(() => process.exit(1), shutdownTimeoutMs).unref();
});