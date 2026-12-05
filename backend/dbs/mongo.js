import mongoose from 'mongoose';
import { env } from '../config/env.js';

export async function connectToDatabase() {
  if (!env.mongodbUri || !env.databaseName) {
    throw new Error('MONGODB_URI and DATABASE_NAME must be configured before startup.');
  }

  mongoose.connection.on('error', (error) => {
    console.error(JSON.stringify({
      level: 'error',
      message: 'MongoDB connection error.',
      errorType: error.name,
    }));
  });

  await mongoose.connect(env.mongodbUri, {
    dbName: env.databaseName,
    serverSelectionTimeoutMS: 10_000,
  });

  console.info(JSON.stringify({
    level: 'info',
    message: 'MongoDB connected.',
  }));
}

export async function disconnectFromDatabase() {
  await mongoose.disconnect();
}
