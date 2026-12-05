import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const bucketCapacity = 60;
const refillIntervalMs = 1_000;
const idleExpirationMs = 2 * 60 * 1_000;
const memoryBuckets = new Map();
let lastMemoryPruneAt = 0;
let ttlIndexPromise;

mongoose.connection.on('disconnected', () => {
  ttlIndexPromise = undefined;
});

function getClientKey(req) {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  return createHash('sha256').update(clientIp).digest('hex');
}

function pruneMemoryBuckets(now) {
  if (now - lastMemoryPruneAt < idleExpirationMs) {
    return;
  }

  lastMemoryPruneAt = now;
  for (const [key, bucket] of memoryBuckets) {
    if (now - bucket.lastRefillAt >= idleExpirationMs) {
      memoryBuckets.delete(key);
    }
  }
}

function consumeMemoryBucket(key, now) {
  pruneMemoryBuckets(now);
  const current = memoryBuckets.get(key);
  const effectiveNow = Math.max(now, current?.lastRefillAt ?? now);
  const elapsedMs = effectiveNow - (current?.lastRefillAt ?? effectiveNow);
  const tokens = Math.min(
    bucketCapacity,
    (current?.tokens ?? bucketCapacity) + elapsedMs / refillIntervalMs,
  );
  const allowed = tokens >= 1;
  const remainingTokens = allowed ? tokens - 1 : tokens;

  memoryBuckets.set(key, { tokens: remainingTokens, lastRefillAt: effectiveNow });
  return { allowed, tokens: remainingTokens };
}

async function ensureTtlIndex(collection) {
  if (!ttlIndexPromise) {
    ttlIndexPromise = collection.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'api_rate_limit_expiration' },
    ).catch((error) => {
      ttlIndexPromise = undefined;
      throw error;
    });
  }

  await ttlIndexPromise;
}

async function consumeMongoBucket(key, now) {
  const database = mongoose.connection.db;
  if (!database) {
    throw new Error('MongoDB must be connected before applying API rate limits.');
  }

  const collection = database.collection('api_rate_limit_buckets');
  await ensureTtlIndex(collection);

  const nowDate = new Date(now);
  const updateBucket = () => collection.findOneAndUpdate(
    { _id: key },
    [
      {
        $set: {
          _refilledTokens: {
            $min: [
              bucketCapacity,
              {
                $add: [
                  { $ifNull: ['$tokens', bucketCapacity] },
                  {
                    $max: [
                      0,
                      {
                        $divide: [
                          {
                            $subtract: [
                              nowDate,
                              { $ifNull: ['$lastRefillAt', nowDate] },
                            ],
                          },
                          refillIntervalMs,
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      },
      {
        $set: {
          tokens: {
            $cond: [
              { $gte: ['$_refilledTokens', 1] },
              { $subtract: ['$_refilledTokens', 1] },
              '$_refilledTokens',
            ],
          },
          requestAllowed: { $gte: ['$_refilledTokens', 1] },
          lastRefillAt: {
            $max: [
              { $ifNull: ['$lastRefillAt', nowDate] },
              nowDate,
            ],
          },
          expiresAt: new Date(now + idleExpirationMs),
        },
      },
      { $unset: '_refilledTokens' },
    ],
    { upsert: true, returnDocument: 'after' },
  );
  let bucket;
  try {
    bucket = await updateBucket();
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
    bucket = await updateBucket();
  }
  const updatedBucket = bucket?.value ?? bucket;

  if (
    !updatedBucket
    || typeof updatedBucket.requestAllowed !== 'boolean'
    || typeof updatedBucket.tokens !== 'number'
  ) {
    throw new Error('MongoDB returned an invalid API rate-limit bucket.');
  }

  return {
    allowed: updatedBucket.requestAllowed,
    tokens: updatedBucket.tokens,
  };
}

export async function tokenBucketRateLimit(req, res, next) {
  try {
    const now = Date.now();
    const key = getClientKey(req);
    const bucket = env.nodeEnv === 'production'
      ? await consumeMongoBucket(key, now)
      : consumeMemoryBucket(key, now);
    const remaining = Math.floor(Math.max(0, bucket.tokens));
    const resetSeconds = Math.ceil(
      ((bucketCapacity - bucket.tokens) * refillIntervalMs) / 1_000,
    );

    res.set('RateLimit-Limit', String(bucketCapacity));
    res.set('RateLimit-Remaining', String(remaining));
    res.set('RateLimit-Reset', String(resetSeconds));

    if (!bucket.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(((1 - bucket.tokens) * refillIntervalMs) / 1_000),
      );
      res.set('Retry-After', String(retryAfterSeconds));
      next(new AppError(429, 'Too many requests. Please try again later.'));
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}
