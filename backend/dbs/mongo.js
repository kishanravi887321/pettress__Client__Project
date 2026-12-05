import mongoose from 'mongoose';
import { env } from '../config/env.js';

let connectionPromise;

mongoose.connection.on('error', (error) => {
  console.error(JSON.stringify({
    level: 'error',
    message: 'MongoDB connection error.',
    errorType: error.name,
  }));
});
mongoose.connection.on('disconnected', () => {
  connectionPromise = undefined;
});

export async function connectToDatabase() {
  if (!env.mongodbUri || !env.databaseName) {
    throw new Error('MONGODB_URI and DATABASE_NAME must be configured before startup.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose.connect(env.mongodbUri, {
    dbName: env.databaseName,
    serverSelectionTimeoutMS: 10_000,
  })
    .then(() => {
      console.info(JSON.stringify({
        level: 'info',
        message: 'MongoDB connected.',
      }));
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = undefined;
      throw error;
    });

  return connectionPromise;
}

export async function disconnectFromDatabase() {
  connectionPromise = undefined;
  await mongoose.disconnect();
}
