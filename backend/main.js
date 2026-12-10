import { createServer } from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectToDatabase, disconnectFromDatabase } from './dbs/mongo.js';

const server = createServer(app);
const shutdownTimeoutMs = 10_000;
let isShuttingDown = false;
let startupPromise;

async function start() {
  await connectToDatabase();

  if (isShuttingDown) {
    return;
  }

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };

    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(env.port, '127.0.0.1');
  });

  console.info(JSON.stringify({
    level: 'info',
    message: `Server listening on http://127.0.0.1:${env.port}`,
    host: '127.0.0.1',
    port: env.port,
    environment: env.nodeEnv,
  }));
}

startupPromise = start().catch(async (error) => {
  console.error(JSON.stringify({
    level: 'error',
    message: 'Server failed to start.',
    errorType: error.name,
  }));
  process.exitCode = 1;

  try {
    await disconnectFromDatabase();
  } catch (disconnectError) {
    console.error(JSON.stringify({
      level: 'error',
      message: 'MongoDB disconnect after startup failure failed.',
      errorType: disconnectError.name,
    }));
  }
});

server.on('error', (error) => {
  console.error(JSON.stringify({
    level: 'error',
    message: 'Server failed.',
    errorType: error.name,
  }));
  process.exitCode = 1;
  void shutdown('server-error');
});

async function shutdown(signal) {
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

  await startupPromise;

  try {
    if (server.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      message: 'Server shutdown failed.',
      errorType: error.name,
    }));
    process.exitCode = 1;
  }

  try {
    await disconnectFromDatabase();
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      message: 'MongoDB disconnect failed.',
      errorType: error.name,
    }));
    process.exitCode = 1;
  }

  clearTimeout(timeout);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', (error) => {
  console.error(JSON.stringify({
    level: 'fatal',
    errorType: error.name,
  }));
  void shutdown('uncaughtException').finally(() => process.exit(1));
});